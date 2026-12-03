"""Revenue sync disabled until a verified transaction source is configured.

The previous version wrote hard-coded sample Stripe amounts as real revenue.
This guard prevents fabricated financial records from being published.
"""
import sys


def main():
    print("Revenue sync disabled: connect and reconcile a verified Stripe data source first.")
    return 2


if __name__ == "__main__":
    sys.exit(main())
