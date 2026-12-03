// Legacy compatibility route disabled.
// All payment requests must use the fixed-price /api/mpesa-stk endpoint,
// which requires configured Daraja credentials and Safaricom verification.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', 'https://esthetics03-ops.github.io');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }
  if (req.method === 'GET' || req.method === 'POST') {
    const action = String((req.body && req.body.action) || req.query?.action || 'system_status').toLowerCase();
    if (action === 'trigger_stk') {
      return res.status(410).json({
        success: false,
        status: 'RETIRED',
        error: 'Legacy payment route retired. Use /api/mpesa-stk.'
      });
    }
    return res.status(503).json({
      systemState: 'DEGRADED - INTEGRATIONS NOT CONFIGURED',
      activeNodes: 0,
      revenueEngineActive: false,
      verified: false
    });
  }
  return res.status(405).json({ error: 'Method Not Allowed' });
}
