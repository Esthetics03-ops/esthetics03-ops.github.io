#!/bin/sh
# Disabled legacy diagnostics script.
# The original version could delete repository files and mirror the entire local
# data directory to a production GCS bucket without validating its contents.
echo "Ledger sync debug is disabled. No local files or cloud resources were changed."
exit 1
