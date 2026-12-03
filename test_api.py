import os
from google.analytics.data_v1beta import BetaAnalyticsDataClient
from google.analytics.data_v1beta.types import RunRealtimeReportRequest, Metric

# Use Google Application Default Credentials. Never embed API keys in source.
PROPERTY_ID = os.getenv("GA4_PROPERTY_ID", "319520471")


def run_actual_test():
    if not os.getenv("GOOGLE_APPLICATION_CREDENTIALS") and not os.getenv("GOOGLE_CLOUD_PROJECT"):
        print("Configure Google Application Default Credentials before running this check.")
        return
    try:
        client = BetaAnalyticsDataClient()
        request = RunRealtimeReportRequest(
            property=f"properties/{PROPERTY_ID}",
            metrics=[Metric(name="activeUsers")],
        )
        response = client.run_realtime_report(request)
        active_users = response.rows[0].metric_values[0].value if response.rows else "0"
        print(f"GA4 realtime query succeeded. Active users: {active_users}")
    except Exception as error:
        print(f"GA4 realtime query failed: {type(error).__name__}: {error}")


if __name__ == "__main__":
    run_actual_test()
