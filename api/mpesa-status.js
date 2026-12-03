// Verifies an STK request directly against Safaricom; never trusts browser claims.
export default async function handler(req, res) {
  const origin = req.headers.origin;
  if (origin === 'https://esthetics03-ops.github.io') {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  try {
    const { checkoutRequestId } = req.body || {};
    if (typeof checkoutRequestId !== 'string' || !/^ws_CO_[A-Za-z0-9]+$/.test(checkoutRequestId)) {
      return res.status(400).json({ error: 'Invalid checkout request reference.' });
    }
    const { MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY } = process.env;
    const mode = (process.env.MPESA_ENVIRONMENT || 'sandbox').toLowerCase();
    if (!['sandbox', 'live'].includes(mode)) return res.status(500).json({ error: 'Invalid M-PESA environment.' });
    if (!MPESA_CONSUMER_KEY || !MPESA_CONSUMER_SECRET || !MPESA_SHORTCODE || !MPESA_PASSKEY) {
      return res.status(503).json({ error: 'M-PESA verification is not configured.' });
    }
    const base = mode === 'live' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';
    const auth = Buffer.from(MPESA_CONSUMER_KEY + ':' + MPESA_CONSUMER_SECRET).toString('base64');
    const tokenResponse = await fetch(base + '/oauth/v1/generate?grant_type=client_credentials', {
      headers: { Authorization: 'Basic ' + auth }
    });
    if (!tokenResponse.ok) return res.status(502).json({ error: 'Safaricom authentication failed.' });
    const { access_token: token } = await tokenResponse.json();
    if (!token) return res.status(502).json({ error: 'Safaricom did not return an access token.' });
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).reduce((o, p) => (o[p.type] = p.value, o), {});
    const timestamp = parts.year + parts.month + parts.day + parts.hour + parts.minute + parts.second;
    const password = Buffer.from(MPESA_SHORTCODE + MPESA_PASSKEY + timestamp).toString('base64');
    const response = await fetch(base + '/mpesa/stkpushquery/v1/query', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: MPESA_SHORTCODE, Password: password, Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return res.status(502).json({ error: 'Safaricom payment verification is temporarily unavailable.' });
    if (String(result.ResultCode) === '0') return res.status(200).json({ status: 'paid', verified: true });
    if (result.ResultCode && String(result.ResultCode) !== '0') {
      return res.status(200).json({ status: 'failed', verified: false, message: result.ResultDesc || 'Payment was not completed.' });
    }
    return res.status(200).json({ status: 'pending', verified: false });
  } catch (error) {
    console.error('M-PESA status error:', error);
    return res.status(500).json({ error: 'Unable to verify M-PESA payment.' });
  }
}
