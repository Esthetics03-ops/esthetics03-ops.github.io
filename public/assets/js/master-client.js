// Legacy client bridge disabled until an authenticated backend is provisioned.
// This file intentionally makes no network requests and cannot initiate payments.
document.addEventListener("DOMContentLoaded", () => {
  const status = document.getElementById("node-status");
  if (status) status.textContent = "NOT CONNECTED";
  document.querySelectorAll("button").forEach(button => {
    if (/send payment prompt/i.test(button.textContent || "")) {
      button.disabled = true;
      button.textContent = "M-PESA unavailable";
      button.title = "Payment processing is disabled until the verified gateway is configured.";
    }
  });
});
