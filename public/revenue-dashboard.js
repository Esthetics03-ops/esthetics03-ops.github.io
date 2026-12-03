(function () {
  "use strict";

  function setText(id, value) {
    const node = document.getElementById(id);
    if (node) node.textContent = value;
  }

  async function safeFetch(url) {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) return null;
      return await response.json();
    } catch (_) {
      return null;
    }
  }

  async function loadDashboard() {
    const statusBox = document.getElementById("statusBox");
    const detailBox = document.getElementById("detail");
    if (statusBox) statusBox.textContent = "LIVE DATA NOT CONNECTED";

    ["adsense_earn", "affiliate_earn", "donations_earn"].forEach(id => setText(id, "Not connected"));
    ["adsense_meta", "affiliate_meta", "donations_meta"].forEach(id => setText(id, "No verified data source connected."));
    setText("detail", "No authenticated financial data source is available.");

    const [ads, affiliate] = await Promise.all([
      safeFetch("./api/adsense.json"),
      safeFetch("./api/affiliate.json")
    ]);

    let connected = 0;
    if (ads && ads.verified === true && ads.metrics && Number.isFinite(Number(ads.metrics.estimatedEarnings))) {
      setText("adsense_earn", new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(Number(ads.metrics.estimatedEarnings)));
      setText("adsense_meta", "Verified AdSense data source");
      connected++;
    }
    if (affiliate && affiliate.verified === true && affiliate.metrics && Number.isFinite(Number(affiliate.metrics.commission_total))) {
      setText("affiliate_earn", new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(Number(affiliate.metrics.commission_total)));
      setText("affiliate_meta", "Verified affiliate data source");
      connected++;
    }

    if (statusBox) statusBox.textContent = connected ? "VERIFIED SOURCES CONNECTED: " + connected : "LIVE DATA NOT CONNECTED";
    if (detailBox && connected === 0) detailBox.textContent = "No verified financial records available. Sample values and simulated payouts are disabled.";
  }

  window.RevenueDashboard = window.RevenueDashboard || {};
  window.RevenueDashboard.init = loadDashboard;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadDashboard, { once: true });
  } else {
    loadDashboard();
  }
})();
