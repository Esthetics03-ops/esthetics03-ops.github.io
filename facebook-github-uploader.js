const axios = require('axios');

const githubToken = process.env.GITHUB_TOKEN;
const facebookAppId = process.env.FACEBOOK_APP_ID;
const facebookAppSecret = process.env.FACEBOOK_APP_SECRET;
const repoOwner = 'Esthetics03-ops';
const repoName = 'esthetics03-ops.github.io';

async function uploadToGitHub(content) {
  if (!githubToken) throw new Error('GITHUB_TOKEN is not configured.');
  if (!content || !content.fileName || !content.content) throw new Error('A filename and base64 content are required.');
  const url = `https://api.github.com/repos/${repoOwner}/${repoName}/contents/${encodeURIComponent(content.fileName)}`;
  const headers = { Authorization: `Bearer ${githubToken}`, 'Content-Type': 'application/json' };
  const response = await axios.put(url, {
    message: content.message || `Upload ${content.fileName}`,
    content: content.content
  }, { headers });
  return response.data;
}

async function getFacebookPageAccessToken() {
  if (!facebookAppId || !facebookAppSecret) throw new Error('FACEBOOK_APP_ID and FACEBOOK_APP_SECRET are not configured.');
  const url = 'https://graph.facebook.com/oauth/access_token';
  const response = await axios.get(url, {
    params: { client_id: facebookAppId, client_secret: facebookAppSecret, grant_type: 'client_credentials' }
  });
  if (!response.data.access_token) throw new Error('Facebook did not return an access token.');
  return response.data.access_token;
}

async function postToFacebook(content) {
  const accessToken = await getFacebookPageAccessToken();
  const response = await axios.post('https://graph.facebook.com/v13.0/me/feed', {
    message: content.message
  }, { params: { access_token: accessToken } });
  return response.data;
}

// No side effects on import. Call explicitly from a secured server-side job.
module.exports = { uploadToGitHub, postToFacebook };
