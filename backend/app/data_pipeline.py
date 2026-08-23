import logging
import os
import re
import sqlite3
from typing import Dict, Any, List
import pandas as pd

logger = logging.getLogger(__name__)

DB_PATH = "poc_database.db"

def clean_column_name(col: str) -> str:
    """Normalize headers to safe, lowercase SQL column names."""
    col = str(col).strip().lower()
    col = re.sub(r'[^a-zA-Z0-9_]', '_', col)
    return re.sub(r'_+', '_', col).strip('_')

def process_and_merge_csvs(file_paths: List[str]) -> Dict[str, Any]:
    """
    Reads multiple CSV files, normalizes schemas, stores each dataset in its own
    individual table (table_1, table_2, ...), generates a unified 'merged_records' table,
    and applies performance indexing.
    """
    if not file_paths or len(file_paths) < 2:
        raise ValueError("At least two valid file paths are required for merging.")

    dataframes = []

    # 1. Parse and validate each CSV independently
    for idx, path in enumerate(file_paths):
        df = None
        try:
            # Primary UTF-8 attempt
            df = pd.read_csv(path, encoding="utf-8", on_bad_lines="skip")
            logger.info("Successfully read '%s' using utf-8 encoding (%d rows).", path, len(df))
        except UnicodeDecodeError:
            try:
                # Fallback Latin-1 attempt for Windows/legacy exports
                df = pd.read_csv(path, encoding="latin1", on_bad_lines="skip")
                logger.warning("Fell back to latin1 encoding for file '%s' (%d rows).", path, len(df))
            except Exception as enc_err:
                logger.error("Encoding decode error on %s: %s", path, str(enc_err))
                raise RuntimeError(f"Failed to decode CSV {path}: {str(enc_err)}")
        except Exception as read_err:
            logger.error("File ingestion error on %s: %s", path, str(read_err))
            raise RuntimeError(f"Error reading CSV {path}: {str(read_err)}")

        if df is None or df.empty:
            raise ValueError(f"File '{path}' is empty or contains no readable tabular data.")

        # Normalize schema headers
        df.columns = [clean_column_name(c) for c in df.columns]
        dataframes.append(df)

    # 2. Persist datasets to SQLite database
    try:
        with sqlite3.connect(DB_PATH) as conn:
            cursor = conn.cursor()

            # Save each individual file into dedicated tables
            for idx, df in enumerate(dataframes):
                table_name = f"table_{idx + 1}"
                df.to_sql(table_name, conn, if_exists="replace", index=False)
                logger.info("Persisted %d rows into individual table '%s'.", len(df), table_name)

            # 3. Concatenate all datasets across overlapping schema
            merged_df = pd.concat(dataframes, ignore_index=True)
            merged_df.drop_duplicates(inplace=True)

            # Persist the unified lakehouse dataset
            merged_df.to_sql("merged_records", conn, if_exists="replace", index=False)
            logger.info("Persisted %d total merged rows into 'merged_records'.", len(merged_df))

            # 4. Performance indexing on high-cardinality query fields
            if "city" in merged_df.columns:
                cursor.execute("CREATE INDEX IF NOT EXISTS idx_city ON merged_records(city);")
            if "age" in merged_df.columns:
                cursor.execute("CREATE INDEX IF NOT EXISTS idx_age ON merged_records(age);")
            if "state" in merged_df.columns:
                cursor.execute("CREATE INDEX IF NOT EXISTS idx_state ON merged_records(state);")

            conn.commit()

        return {
            "status": "success",
            "total_rows": len(merged_df),
            "columns": list(merged_df.columns),
            "tables_created": [f"table_{i + 1}" for i in range(len(dataframes))] + ["merged_records"]
        }

    except sqlite3.Error as sql_err:
        logger.error("SQLite storage failure: %s", str(sql_err))
        raise RuntimeError(f"Database error during merge ingestion: {str(sql_err)}")
    except Exception as pipe_err:
        logger.error("Data pipeline unexpected failure: %s", str(pipe_err))
        raise RuntimeError(f"Unexpected error in pipeline execution: {str(pipe_err)}")