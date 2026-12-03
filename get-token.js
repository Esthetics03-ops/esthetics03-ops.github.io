const axios = require('axios');

async function getDarajaAccessToken() {
  const consumerKey = process.env.MPESA_CONSUMER_KEY;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
  const mode = (process.env.MPESA_ENVIRONMENT || 'sandbox').toLowerCase();

  if (!consumerKey || !consumerSecret || !['sandbox', 'live'].includes(mode)) {
    throw new Error('Set valid MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET and MPESA_ENVIRONMENT variables.');
  }

  const baseUrl = mode === 'live' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
  const response = await axios.get(
    baseUrl + '/oauth/v1/generate?grant_type=client_credentials',
    { headers: { Authorization: `Basic ${auth}` } }
  );
  const token = response.data.access_token;
  if (!token) throw new Error('Safaricom did not return an access token.');
  console.log('Daraja OAuth succeeded. Access token is intentionally not printed.');
  return token;
}

if (require.main === module) {
  getDarajaAccessToken().catch(error => {
    console.error('Daraja authentication failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { getDarajaAccessToken };
