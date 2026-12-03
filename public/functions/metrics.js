// Legacy Netlify function disabled.
// The previous implementation returned randomly generated visitor and revenue
// metrics and contained a hard-coded Google API key. Do not publish those values.
exports.handler = async function () {
  return {
    statusCode: 503,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    },
    body: JSON.stringify({
      error: "Metrics connector is not configured.",
      verified: false
    })
  };
};
