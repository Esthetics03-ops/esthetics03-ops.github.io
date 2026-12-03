const axios = require('axios');

async function getDarajaAccessToken() {
  const consumerKey = process.env.MPESA_CONSUMER_KEY;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
  const mode = (process.env.MPESA_ENVIRONMENT || 'sandbox').toLowerCase();

  if (!consumerKey || !consumerSecret) {
    throw new Error('Missing MPESA_CONSUMER_KEY or MPESA_CONSUMER_SECRET environment variables.');
  }
  if (!['sandbox', 'live'].includes(mode)) {
    throw new Error('MPESA_ENVIRONMENT must be sandbox or live.');
  }

  const base = mode === 'live' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';
  const auth = Buffer.from(consumerKey + ':' + consumerSecret).toString('base64');
  const response = await axios.get(base + '/oauth/v1/generate?grant_type=client_credentials', {
    headers: { Authorization: 'Basic ' + auth },
    timeout: 15000
  });
  const token = response.data && response.data.access_token;
  if (!token) throw new Error('Safaricom did not return an access token.');
  // Never print or persist the bearer token.
  return token;
}

if (require.main === module) {
  getDarajaAccessToken()
    .then(() => console.log('Safaricom authentication succeeded; token was not displayed.'))
    .catch(error => {
      console.error('Safaricom authentication failed:', error.message);
      process.exitCode = 1;
    });
}

module.exports = { getDarajaAccessToken };
