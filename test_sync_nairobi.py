"""Offline validation for the retired M-PESA callback mock.

This script intentionally makes no network requests and cannot create a payment,
ledger entry, or receipt. Use Safaricom sandbox credentials for integration tests.
"""
import json

MOCK_CALLBACK = {
    "Body": {
        "stkCallback": {
            "CheckoutRequestID": "ws_CO_TEST_REFERENCE",
            "ResultCode": 0,
            "ResultDesc": "Test fixture only; not a real payment."
        }
    }
}

def main():
    callback = MOCK_CALLBACK["Body"]["stkCallback"]
    assert callback["CheckoutRequestID"].startswith("ws_CO_")
    assert callback["ResultCode"] == 0
    print("Offline callback fixture is structurally valid. No payment was sent or verified.")

if __name__ == "__main__":
    main()
