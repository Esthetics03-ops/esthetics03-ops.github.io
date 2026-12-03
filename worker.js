// Legacy Cloudflare Worker disabled.
// The previous worker embedded a Google API key and returned fabricated
// affiliate, AdSense and article metrics. Replace only after OAuth-backed
// GA4/AdSense connectors and verified affiliate data are configured.
addEventListener("fetch", event => {
  event.respondWith(new Response(JSON.stringify({
    error: "Metrics connector is not configured.",
    verified: false
  }), {
    status: 503,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "https://esthetics03-ops.github.io"
    }
  }));
});
