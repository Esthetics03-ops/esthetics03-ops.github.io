# Finance and Google Sheets integration status

## Current verified state

- `config.json` is metadata-only; its `metrics` field is null.
- The finance controls page uses historical owner-supplied figures and browser-local assumptions. It is not a live AdSense, GA4, affiliate, Stripe, M-Pesa, or payout ledger.
- The current repository does not contain the documented `scripts/finance-sync.js` collector or the documented `.github/workflows/daily-finance-sync.yml` workflow.
- `.github/workflows/sheets_sync.yml` is a placeholder workflow, not a functioning Google Sheets integration.
- `API/adSense.json` and `api/affiliate.json` are explicitly marked mock data and must not be used as current provider balances.
- No service-account credential or authenticated Sheets endpoint is committed to the repository. Keep credentials in GitHub/Vercel encrypted secrets, never in source files or public `config.json`.

## Required setup before live synchronization

1. Confirm the spreadsheet tab name and the exact cells/columns that contain dated revenue, source, amount, currency, transaction/reference ID, status, and any expense or payout fields.
2. Create or select a Google service account and share the spreadsheet with its service-account email using the minimum required access. For a read-only dashboard, grant Viewer access.
3. Store the service-account JSON as an encrypted secret named `GOOGLE_SERVICE_ACCOUNT_JSON` in the deployment environment. Do not paste private keys into chat, issues, commits, or a public file.
4. Store the spreadsheet ID and selected range as server-side environment variables (for example, `GOOGLE_SHEETS_SPREADSHEET_ID` and `GOOGLE_SHEETS_RANGE`). Do not publish a private ledger's ID in frontend JavaScript.
5. Implement and test a server-side, read-only Sheets API endpoint before connecting dashboard values. The endpoint must return source timestamps and a clear stale/unavailable state; it must never invent zero balances when a request fails.
6. Connect GA4 using the numeric GA4 property ID (not a browser measurement ID beginning with `G-`) and grant the service account read access to the property.
7. Add AdSense and affiliate reporting only through their authenticated reporting APIs or verified exports. Do not treat sample JSON files as live data.
8. Test against a non-production copy of the sheet, verify totals against provider statements, then enable production read access.

## Data integrity rules

- Keep historical snapshots, pending balances, estimated balances, and confirmed payouts separate.
- Preserve the source currency and source timestamp for every imported amount.
- Use idempotent transaction/reference IDs to prevent duplicate imports.
- Do not write payment credentials, Google service-account private keys, bank account details, or M-Pesa secrets to the repository.
- Do not claim that a sync is live until the endpoint returns verified source data and the dashboard displays its last successful synchronization time.

## Current blocker

The Google Sheets connection is not enabled in the available ChatGPT app connections, and the repository has no authenticated Sheets endpoint. Repository access alone does not authorize access to the spreadsheet. The actual sheet layout and service-account sharing must be confirmed before field mappings can be implemented safely.
