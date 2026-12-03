import json
import os
import threading
import time
from datetime import datetime
from pathlib import Path
from git import Repo
from googleapiclient.discovery import build
from oauth2client.file import Storage
from oauth2client.client import flow_from_clientsecrets
from oauth2client.tools import run_flow
from google.analytics.data_v1beta import BetaAnalyticsDataClient
from google.analytics.data_v1beta.types import RunRealtimeReportRequest, Metric
from telegram import Update
from telegram.ext import ApplicationBuilder, CommandHandler, ContextTypes

GITHUB_MODE = "GOOGLE_CREDENTIALS_JSON" in os.environ
if GITHUB_MODE:
    print("GitHub Actions environment detected")
    Path("credentials.json").write_text(os.environ["GOOGLE_CREDENTIALS_JSON"])
    Path("adsense_auth_token.dat").write_text(os.environ["ADSENSE_TOKEN_DAT"])
else:
    print("Local environment detected")

os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = "credentials.json"
JSON_PATH = "config.json"
REPO_PATH = "./"
ADSENSE_PUB = "pub-1959507280210179"
GA4_PROPERTY_ID = "319520471"
CLIENT_SECRETS = os.getenv("ADSENSE_CLIENT_SECRETS_FILE", "client_secrets.json")
ADSENSE_SCOPE = ["https://www.googleapis.com/auth/adsense.readonly"]
TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "YOUR_TELEGRAM_BOT_TOKEN")
CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "YOUR_CHAT_ID")


def get_adsense_service():
    storage = Storage("adsense_auth_token.dat")
    credentials = storage.get()
    if not credentials or credentials.invalid:
        if GITHUB_MODE:
            raise RuntimeError("ADSENSE_TOKEN_DAT expired. Re-authenticate and update GitHub Secrets.")
        if not Path(CLIENT_SECRETS).is_file():
            raise FileNotFoundError(
                f"Google OAuth client file not found: {CLIENT_SECRETS}. "
                "Supply a fresh OAuth client JSON locally; do not commit it."
            )
        flow = flow_from_clientsecrets(CLIENT_SECRETS, scope=ADSENSE_SCOPE)
        credentials = run_flow(flow, storage)
    return build("adsense", "v2", credentials=credentials, cache_discovery=False)


def get_live_adsense_earnings():
    try:
        service = get_adsense_service()
        result = service.accounts().reports().generate(
            account=f"accounts/{ADSENSE_PUB}",
            dateRange="TODAY",
            metrics=["ESTIMATED_EARNINGS"],
        ).execute()
        return float(result.get("totals", {}).get("cells", [{}])[0].get("value", 0.0))
    except Exception as error:
        print(f"AdSense API error: {error}")
        return 0.0


def get_active_users():
    try:
        client = BetaAnalyticsDataClient()
        request = RunRealtimeReportRequest(
            property=f"properties/{GA4_PROPERTY_ID}",
            metrics=[Metric(name="activeUsers")],
        )
        response = client.run_realtime_report(request)
        return int(response.rows[0].metric_values[0].value) if response.rows else 0
    except Exception as error:
        print(f"GA4 error: {error}")
        return 0


def perform_sync():
    print(f"Syncing APIs: {datetime.now().strftime('%H:%M:%S')}")
    active_now = get_active_users()
    live_adsense = get_live_adsense_earnings()
    current_affiliate = 89.30
    try:
        with open(JSON_PATH, "r") as file:
            data = json.load(file)
        current_month = datetime.now().strftime("%B %Y")
        if data["history"][-1]["month"] != current_month:
            data["history"][-1]["status"] = "PAID"
            data["history"].append({
                "month": current_month, "revenue": 0.0,
                "status": "ACTIVE", "method": "Electronic",
            })
            if len(data["history"]) > 4:
                data["history"].pop(0)
        data["history"][-1]["revenue"] = live_adsense + current_affiliate
        total_gross = sum(item["revenue"] for item in data["history"])
        current_rpm = live_adsense / active_now * 1000 if active_now > 0 else 0.0
        id_map = {
            "stat-adsense": live_adsense, "stat-affiliate": current_affiliate,
            "stat-active": active_now, "stat-rpm": current_rpm,
            "stat-total-gross": total_gross,
        }
        for tracker in data.get("trackers", []):
            if tracker["id"] in id_map:
                tracker["value"] = id_map[tracker["id"]]
        data["project_info"]["last_audit"] = datetime.now().strftime("%Y-%m-%d %H:%M")
        data["chartData"]["labels"] = [month["month"][:3] for month in data["history"]]
        data["chartData"]["points"] = [month["revenue"] for month in data["history"]]
        with open(JSON_PATH, "w") as file:
            json.dump(data, file, indent=4)
        if not GITHUB_MODE:
            repository = Repo(REPO_PATH)
            repository.git.add(JSON_PATH)
            if repository.is_dirty():
                repository.index.commit(f"Live Sync: ${total_gross:.2f} | {active_now} Active")
                repository.remote(name="origin").push()
                print("GitHub updated.")
        return True
    except Exception as error:
        print(f"Master sync failure: {error}")
        return False


async def sync_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if str(update.effective_chat.id) == CHAT_ID:
        await update.message.reply_text("Performing live audit...")
        await update.message.reply_text(
            "Dashboard synchronized." if perform_sync() else "Sync failed. Check console logs."
        )


def background_loop():
    while True:
        perform_sync()
        time.sleep(600)


if __name__ == "__main__":
    if GITHUB_MODE:
        perform_sync()
    else:
        threading.Thread(target=background_loop, daemon=True).start()
        print(f"Esthetics Hub Engine Online | GA4: {GA4_PROPERTY_ID}")
        if "YOUR_TELEGRAM" not in TOKEN:
            app = ApplicationBuilder().token(TOKEN).build()
            app.add_handler(CommandHandler("sync", sync_command))
            app.run_polling()
        else:
            print("Telegram token missing. Running timer mode only.")
            while True:
                time.sleep(1)
