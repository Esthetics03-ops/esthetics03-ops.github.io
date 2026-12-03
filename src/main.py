import os
from pathlib import Path
import google.auth
from google.cloud import bigquery


def load_data_to_bigquery(json_file_path: str, table_id: str, write_disposition: str) -> None:
    """Load an explicitly selected JSON snapshot into BigQuery."""
    credentials, default_project = google.auth.default()
    project_id = os.getenv("GCP_PROJECT_ID") or default_project
    if not project_id:
        raise RuntimeError("GCP_PROJECT_ID is missing from environment and ADC.")

    client = bigquery.Client(project=project_id, credentials=credentials)
    disposition = {
        "WRITE_APPEND": bigquery.WriteDisposition.WRITE_APPEND,
        "WRITE_TRUNCATE": bigquery.WriteDisposition.WRITE_TRUNCATE,
        "WRITE_EMPTY": bigquery.WriteDisposition.WRITE_EMPTY,
    }.get(write_disposition)
    if disposition is None:
        raise RuntimeError("Choose an explicit GCP_BIGQUERY_WRITE_DISPOSITION.")

    job_config = bigquery.LoadJobConfig(
        source_format=bigquery.SourceFormat.NEWLINE_DELIMITED_JSON,
        write_disposition=disposition,
    )
    with open(json_file_path, "rb") as source_file:
        job = client.load_table_from_file(source_file, table_id, job_config=job_config)
    job.result()
    print(f"Loaded {job.output_rows} rows into {table_id} using {write_disposition}.")


if __name__ == "__main__":
    data_file = Path("gbp_data.json")
    if not data_file.exists():
        print("No gbp_data.json source file found; nothing was uploaded.")
        raise SystemExit(0)

    disposition = os.getenv("GCP_BIGQUERY_WRITE_DISPOSITION", "")
    if disposition not in {"WRITE_APPEND", "WRITE_TRUNCATE", "WRITE_EMPTY"}:
        raise SystemExit(
            "Upload blocked: explicitly set GCP_BIGQUERY_WRITE_DISPOSITION "
            "to WRITE_APPEND, WRITE_TRUNCATE or WRITE_EMPTY."
        )

    project_id = os.getenv("GCP_PROJECT_ID")
    dataset = os.getenv("GCP_BIGQUERY_DATASET") or "esthetics_hub_data"
    table = os.getenv("GCP_BIGQUERY_TABLE") or "gbp_performance"
    if project_id:
        table_id = f"{project_id}.{dataset}.{table}"
    else:
        _, default_project = google.auth.default()
        if not default_project:
            raise SystemExit("Upload blocked: GCP project ID is not available.")
        table_id = f"{default_project}.{dataset}.{table}"

    load_data_to_bigquery(str(data_file), table_id, disposition)
