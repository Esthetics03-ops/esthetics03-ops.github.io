/**
 * The Esthetics Hub - Master Client Connector
 * Uses the same-origin, fixed-price Daraja API. Payment success is never
 * displayed until the server verifies the CheckoutRequestID with Safaricom.
 */

document.addEventListener("DOMContentLoaded", () => {
  syncLiveTelemetry();
  bindPaymentEngine();
});

async function syncLiveTelemetry() {
  try {
    const response = await fetch("/api/sync-engine?action=system_status", { cache: "no-store" });
    const data = await response.json();
    console.info("[Esthetics Hub] Integration status:", data.systemState || "unknown");
  } catch (error) {
    console.warn("[Esthetics Hub] Telemetry unavailable:", error.message);
  }
}

function bindPaymentEngine() {
  document.querySelectorAll("button").forEach(button => {
    if (!button.textContent.includes("Send Payment Prompt")) return;
    button.addEventListener("click", async event => {
      event.preventDefault();
      const phoneInput = document.querySelector("input[type='tel'], input[type='text']");
      const phone = phoneInput ? phoneInput.value.trim() : "";
      if (!phone) {
        alert("Enter a valid Kenyan M-PESA phone number.");
        return;
      }

      const originalText = button.textContent;
      button.disabled = true;
      button.textContent = "Requesting M-PESA prompt…";
      try {
        const response = await fetch("/api/mpesa-stk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone })
        });
        const data = await response.json();
        if (!response.ok || data.accepted !== true || !data.checkoutRequestId) {
          throw new Error(data.error || "M-PESA payment is not configured.");
        }

        button.textContent = "Awaiting Safaricom confirmation…";
        for (let attempt = 0; attempt < 20; attempt++) {
          await new Promise(resolve => setTimeout(resolve, 3000));
          const checkResponse = await fetch("/api/mpesa-status", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ checkoutRequestId: data.checkoutRequestId })
          });
          const check = await checkResponse.json();
          if (!checkResponse.ok) throw new Error(check.error || "Payment verification failed.");
          if (check.status === "paid" && check.verified === true) {
            alert("Safaricom has verified the payment. Digital access fulfillment is not connected yet.");
            return;
          }
          if (check.status === "failed") throw new Error(check.message || "Payment was not completed.");
        }
        alert("Payment is still pending. Check your M-PESA messages before trying again.");
      } catch (error) {
        alert(error.message || "Payment could not be initiated.");
      } finally {
        button.textContent = originalText;
        button.disabled = false;
      }
    });
  });
}
