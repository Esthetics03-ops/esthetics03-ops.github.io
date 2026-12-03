"""Legacy sync engine disabled.

The previous daemon hard-coded affiliate revenue, wrote unverified values into
public config.json and could push those changes directly to the main branch.
A verified, authenticated source-of-truth pipeline must replace it before
financial synchronization is re-enabled.
"""
raise SystemExit(
    "Legacy sync engine disabled: no verified affiliate/AdSense reconciliation "
    "pipeline is configured. No files or Git branches were modified."
)
