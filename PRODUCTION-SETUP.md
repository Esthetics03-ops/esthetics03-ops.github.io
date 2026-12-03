# Production hardening checklist — The Esthetics Hub Nairobi

## Current state
- The existing site is a static HTML website with Vercel serverless functions under /api.
- M-PESA frontend simulation has been removed from the production homepage flow.
- The only paid offer wired in this checkout is KES 499. The amount is fixed on the server; the browser cannot choose it.
- A payment is shown as successful only after the server queries Safaricom Daraja and receives ResultCode 0.
- The callback endpoint acknowledges valid callbacks but does not grant access. The browser-side status check queries Safaricom directly.
- No payment database is configured in this project. Do not use this implementation as a substitute for durable order/account entitlements or recurring subscriptions.

## Required Vercel production environment variables
Set these in the Vercel project dashboard; do not commit secrets:
- MPESA_ENVIRONMENT = sandbox (keep sandbox until Safaricom live credentials and go-live approval are confirmed)
- MPESA_CONSUMER_KEY
- MPESA_CONSUMER_SECRET
- MPESA_SHORTCODE
- MPESA_PASSKEY
- MPESA_CALLBACK_URL = https://esthetics03-ops-github-io.vercel.app/api/mpesa-callback (replace with the confirmed production domain if different)
- MPESA_TRANSACTION_TYPE = CustomerPayBillOnline (use CustomerBuyGoodsOnline only when the shortcode is a Till)

All M-PESA secrets are currently blank in Vercel. The API will fail closed until they are configured. Never set live mode without live credentials, a verified callback URL, a correct shortcode transaction type, and a real low-value end-to-end test.

## Stripe
The connected Stripe account available to this workspace is sandbox-only. No live Stripe credentials are configured in Vercel. Do not represent Stripe checkout as live or accept live payments until a live account and server-side secret/webhook signing secret are configured and tested.

## Before production launch
1. Configure secrets in Vercel (never in GitHub).
2. Confirm the Vercel production domain and callback URL.
3. Test Daraja sandbox STK initiation, cancellation, timeout, failed payment and successful payment.
4. Add durable order/entitlement storage before selling account-based access or subscriptions.
5. Add Stripe Checkout + signed webhook verification only after live account credentials are available.
6. Test legal/privacy links, consent controls, SEO metadata, mobile layout, analytics events and ad placement.
7. Verify deployment is READY and publicly accessible on the intended domain.
