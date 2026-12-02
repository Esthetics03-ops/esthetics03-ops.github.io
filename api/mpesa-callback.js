// Safaricom callback receiver. Entitlements are verified by querying Daraja from
// /api/mpesa-status; this endpoint intentionally does not unlock access or trust
// the callback body as proof of payment.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ResultCode: 1, ResultDesc: 'Method Not Allowed' });
  const callback = req.body && req.body.Body && req.body.Body.stkCallback;
  if (!callback || typeof callback.CheckoutRequestID !== 'string') {
    return res.status(400).json({ ResultCode: 1, ResultDesc: 'Invalid callback payload' });
  }
  console.info('Safaricom callback received for checkout request:', callback.CheckoutRequestID);
  return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
}
