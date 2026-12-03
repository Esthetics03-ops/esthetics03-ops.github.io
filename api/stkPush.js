// Legacy duplicate STK endpoint disabled to prevent a variable-amount route
// bypassing the fixed-price, verified /api/mpesa-stk payment flow.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(410).json({
    error: 'This legacy endpoint is retired. Use /api/mpesa-stk after Daraja configuration is completed.'
  });
}
