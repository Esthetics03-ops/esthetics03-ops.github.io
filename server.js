const express = require('express');
const cors = require('cors');
const fs = require('fs');
const fsPromises = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const LEDGER_FILE = path.join(__dirname, 'ledger.json');

// 1. GLOBAL MIDDLEWARE
app.use(cors({
    origin: 'https://esthetics03-ops.github.io',
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '32kb' }));

// Ledger access is disabled until an explicit server-side token is configured.
const API_INGEST_TOKEN = process.env.API_INGEST_TOKEN || '';
function requireApiToken(req, res, next) {
    if (!API_INGEST_TOKEN) return res.status(503).json({ success: false, message: 'Ledger API is disabled until API_INGEST_TOKEN is configured.' });
    const authorization = String(req.headers.authorization || '');
    const supplied = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    const expectedBuffer = Buffer.from(API_INGEST_TOKEN);
    const suppliedBuffer = Buffer.from(supplied);
    if (suppliedBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)) {
        return res.status(401).json({ success: false, message: 'Unauthorized.' });
    }
    return next();
}

// Initialize file synchronously ONCE during startup boot sequence
if (!fs.existsSync(LEDGER_FILE)) {
    fs.writeFileSync(LEDGER_FILE, JSON.stringify({ transactions: [], metrics: {} }, null, 2));
}

// 2. PRODUCTION API ENDPOINTS

/**
 * POST Endpoint: Ingests traffic metrics, monetization payloads, or M-Pesa/MindSync triggers
 */
app.post('/api/v1/push-data', requireApiToken, async (req, res) => {
    try {
        const { timestamp, type, amount, status, metadata } = req.body;

        // Strict validation checks
        if (!type || amount === undefined || isNaN(parseFloat(amount))) {
            return res.status(400).json({ 
                success: false, 
                message: "Validation Error: 'type' string and numeric 'amount' are mandatory." 
            });
        }

        const rawData = await fsPromises.readFile(LEDGER_FILE, 'utf8');
        const fileData = JSON.parse(rawData);

        const currentRecord = {
            id: `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            timestamp: timestamp || new Date().toISOString(),
            type: type, 
            amount: parseFloat(amount),
            status: status || "processed",
            metadata: metadata || {}
        };

        fileData.transactions.push(currentRecord);
        await fsPromises.writeFile(LEDGER_FILE, JSON.stringify(fileData, null, 2));

        console.log(`[DATA INGESTED] ${currentRecord.id} | Amount: $${currentRecord.amount}`);

        return res.status(200).json({
            success: true,
            message: "Data pipeline ingestion complete.",
            recordId: currentRecord.id
        });

    } catch (error) {
        console.error("🚨 Pipeline Ingestion Core Error:", error);
        return res.status(500).json({ success: false, message: "Internal server error during data write." });
    }
});

/**
 * COMPATIBILITY ROUTE: Bridges frontend 'trigger_stk' calls to the new ledger/push pipeline
 */
app.post('/api/sync-engine', async (req, res) => {
    try {
        const { action, phone, amount } = req.body;

        if (action === 'trigger_stk') {
            // The legacy route does not contact Safaricom. Fail closed rather than
            // recording or reporting an STK push that was never submitted.
            return res.status(503).json({
                success: false,
                status: 'NOT_CONFIGURED',
                error: 'Legacy STK route disabled. Use /api/mpesa-stk after Daraja credentials and callback verification.'
            });
        }

        // Default system status handler for GET/POST sync-engine
        return res.status(200).json({
            domain: 'https://esthetics03-ops.github.io',
            systemState: 'SYSTEM READY',
            activeNodes: 3,
            masterHubVersion: 'v24.0.0',
            revenueEngineActive: true,
            lastReconciliation: new Date().toISOString()
        });

    } catch (err) {
        console.error("🚨 Sync Engine Error:", err);
        return res.status(500).json({ success: false, error: err.message });
    }
});

app.get('/api/sync-engine', async (req, res) => {
    return res.status(200).json({
        domain: 'https://esthetics03-ops.github.io',
        systemState: 'SYSTEM READY',
        activeNodes: 3,
        masterHubVersion: 'v24.0.0',
        revenueEngineActive: true,
        lastReconciliation: new Date().toISOString()
    });
});

/**
 * GET Endpoint: Reads and returns the aggregated system ledger data
 */
app.get('/api/v1/ledger', requireApiToken, async (req, res) => {
    try {
        const rawData = await fsPromises.readFile(LEDGER_FILE, 'utf8');
        const fileData = JSON.parse(rawData);
        res.status(200).json(fileData);
    } catch (error) {
        console.error("🚨 Ledger Retrieval Error:", error);
        res.status(500).json({ success: false, message: "Error parsing the tracking ledger." });
    }
});

// 3. EXECUTE SYSTEM ENGINE
app.listen(PORT, () => {
    console.log(`🚀 Automated Data Engine live on port ${PORT}`);
    console.log(`📊 Local system ledger database linked at: ${LEDGER_FILE}`);
});
