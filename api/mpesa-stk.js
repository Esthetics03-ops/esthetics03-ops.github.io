// Server-side Safaricom Daraja STK Push. Price is deliberately fixed server-side.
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
    const { phone } = req.body || {};
    let cleanPhone = String(phone || '').replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) cleanPhone = '254' + cleanPhone.slice(1);
    if (!/^254[17]\d{8}$/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Enter a valid Kenyan mobile number, e.g. 2547XXXXXXXX.' });
    }

    const { MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, MPESA_CALLBACK_URL } = process.env;
    const mode = (process.env.MPESA_ENVIRONMENT || 'sandbox').toLowerCase();
    const transactionType = process.env.MPESA_TRANSACTION_TYPE || 'CustomerPayBillOnline';
    if (!['sandbox', 'live'].includes(mode)) return res.status(500).json({ error: 'Invalid M-PESA environment.' });
    if (!MPESA_CONSUMER_KEY || !MPESA_CONSUMER_SECRET || !MPESA_SHORTCODE || !MPESA_PASSKEY || !MPESA_CALLBACK_URL) {
      return res.status(503).json({ error: 'M-PESA is not configured yet. No payment has been requested.' });
    }
    if (!/^https:\/\//i.test(MPESA_CALLBACK_URL)) return res.status(500).json({ error: 'M-PESA callback URL must use HTTPS.' });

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
    const payload = {
      BusinessShortCode: MPESA_SHORTCODE, Password: password, Timestamp: timestamp,
      TransactionType: transactionType, Amount: 499, PartyA: cleanPhone,
      PartyB: MPESA_SHORTCODE, PhoneNumber: cleanPhone, CallBackURL: MPESA_CALLBACK_URL,
      AccountReference: 'EstheticsHub', TransactionDesc: 'Wellness protocol access'
    };
    const response = await fetch(base + '/mpesa/stkpush/v1/processrequest', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ResponseCode !== '0' || !result.CheckoutRequestID) {
      return res.status(502).json({ error: result.errorMessage || result.ResponseDescription || 'Safaricom did not accept the STK request.' });
    }
    return res.status(200).json({
      accepted: true,
      checkoutRequestId: result.CheckoutRequestID,
      customerMessage: result.CustomerMessage || 'Check your phone and enter your M-PESA PIN.'
    });
  } catch (error) {
    console.error('M-PESA STK error:', error);
    return res.status(500).json({ error: 'Unable to initiate M-PESA payment.' });
  }
}
