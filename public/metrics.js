// Legacy client-side dashboard metrics disabled.
// The old script generated synthetic visitors and revenue. Do not display those
// figures as analytics. A verified connector can populate this object later.
window.ESTHETICS_METRICS = Object.freeze({
  verified: false,
  status: "not_configured",
  data: null
});
document.dispatchEvent(new CustomEvent("esthetics:metrics-unavailable", {
  detail: window.ESTHETICS_METRICS
}));
