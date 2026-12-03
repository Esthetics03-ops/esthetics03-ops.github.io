// The previous injector fabricated wellness percentages and system uptime.
// Keep status explicit until a real authenticated telemetry source is connected.
(function () {
  function markUnavailable() {
    const uptimeNode = document.getElementById("system-uptime");
    if (uptimeNode) uptimeNode.textContent = "—";
    const stateNode = document.getElementById("system-state");
    if (stateNode) stateNode.textContent = "SYSTEM_STATE: NOT CONNECTED";
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", markUnavailable, { once: true });
  } else {
    markUnavailable();
  }
})();
