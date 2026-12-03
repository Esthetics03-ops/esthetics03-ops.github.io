"""Disabled legacy generator.

The previous script could overwrite the production index.html with a generated
placeholder site. It is intentionally disabled to preserve existing website
assets and content. Use the reviewed GitHub/Vercel deployment workflow instead.
"""
raise SystemExit(
    "Deployment generation is disabled to protect the existing website. "
    "Use the reviewed recovery branch and deployment pipeline."
)
