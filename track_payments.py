import os
import json
from pathlib import Path
import requests
from google.oauth2 import service_account
from googleapiclient.discovery import build


def check_google_payments():
    secret_json = os.environ.get("GOOGLE_CREDENTIALS")
    if not secret_json:
        print("GOOGLE_CREDENTIALS is not configured.")
        return 2

    try:
        info = json.loads(secret_json)
        scopes = ["https://www.googleapis.com/auth/adsense.readonly"]
        creds = service_account.Credentials.from_service_account_info(info, scopes=scopes)
        service = build("adsense", "v2", credentials=creds)
        accounts = service.accounts().list().execute().get("accounts", [])
        if not accounts:
            print("Authenticated, but no AdSense accounts were returned.")
            return 1

        account_id = accounts[0]["name"]
        payments = service.accounts().payments().list(parent=account_id).execute().get("payments", [])
        if not payments:
            print("No AdSense payment records were returned.")
            return 0

        latest = payments[0]
        status = "UNDER_REVIEW" if latest.get("underReview", False) else "PAYMENT_RECORD_RETURNED"
        payload = {
            "last_updated": latest.get("paymentDate"),
            "reference": (latest.get("name") or "").split("/")[-1],
            "amount": float(latest.get("amount", 0)),
            "currency": "USD",
            "status": status,
            "source": "Google AdSense API"
        }

        # Payment details are private; save locally under ignored outputs/, never publish to GitHub Pages.
        output_dir = Path("outputs")
        output_dir.mkdir(exist_ok=True)
        (output_dir / "payment_status.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")

        if status == "UNDER_REVIEW":
            trigger_alert(payload)
        print("AdSense payment record retrieved and saved privately. No bank settlement is inferred.")
        return 0

    except Exception as error:
        print(f"AdSense payment lookup failed: {type(error).__name__}: {error}")
        return 1


def trigger_alert(data):
    bot_token = os.environ.get("TELEGRAM_BOT_TOKEN")
    chat_id = os.environ.get("TELEGRAM_CHAT_ID")
    if bot_token and chat_id:
        message = (
            "AdSense payment review notice\n"
            f"Reference: {data['reference']}\n"
            f"Amount: {data['amount']} {data['currency']}\n"
            "Status: UNDER_REVIEW. Check the AdSense account directly."
        )
        requests.post(
            f"https://api.telegram.org/bot{bot_token}/sendMessage",
            json={"chat_id": chat_id, "text": message},
            timeout=15
        )


if __name__ == "__main__":
    raise SystemExit(check_google_payments())
