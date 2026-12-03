const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

const SHEET_IDS = {
  revenueDashboard: process.env.SHEET_REVENUE_DASHBOARD_ID,
  trafficMetrics: process.env.SHEET_TRAFFIC_METRICS_ID,
  bioSyncConfig: process.env.SHEET_BIOSYNC_CONFIG_ID,
  adsenseTracker: process.env.SHEET_ADSENSE_TRACKER_ID,
  businessSettings: process.env.SHEET_BUSINESS_SETTINGS_ID,
  auditLogs: process.env.SHEET_AUDIT_LOGS_ID
};

async function authenticateGoogle() {
  const credentialsJson = process.env.GOOGLE_CREDENTIALS_JSON;
  if (!credentialsJson) throw new Error('GOOGLE_CREDENTIALS_JSON is not configured.');
  const credentials = JSON.parse(credentialsJson);
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly']
  });
  return google.sheets({ version: 'v4', auth });
}

async function fetchSheetData(sheets, spreadsheetId, range = 'Sheet1!A1:Z100') {
  const response = await sheets.spreadsheets.values.get({ spreadsheetId, range });
  return response.data.values || [];
}

async function runPipeline() {
  const missing = Object.entries(SHEET_IDS).filter(([, id]) => !id).map(([key]) => key);
  if (missing.length) throw new Error('Missing sheet ID configuration: ' + missing.join(', '));

  const sheets = await authenticateGoogle();
  const aggregatedData = {};

  for (const [key, id] of Object.entries(SHEET_IDS)) {
    console.log('Reading configured spreadsheet:', key);
    aggregatedData[key] = await fetchSheetData(sheets, id);
  }

  // Spreadsheet data may contain private financial or operational information.
  // Keep the export in the ignored local outputs directory, never in public /data.
  const outputDir = path.join(__dirname, 'outputs');
  fs.mkdirSync(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, 'master-metrics.json');
  fs.writeFileSync(outputPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    source: 'Google Sheets API',
    verified: true,
    sheets: aggregatedData
  }, null, 2));
  console.log('Private spreadsheet export saved to ignored outputs/master-metrics.json');
}

runPipeline().catch(error => {
  console.error('Google Sheets sync failed:', error.message);
  process.exitCode = 1;
});
