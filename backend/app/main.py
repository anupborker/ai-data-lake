import os
import shutil
import sqlite3
import logging
from typing import List, Dict, Any, Optional
import pandas as pd
from fastapi import FastAPI, UploadFile, File, HTTPException, status, Query
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .data_pipeline import process_and_merge_csvs
from .ai_engine import AIQueryService

logging.basicConfig(
    level=logging.INFO, 
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("main")

app = FastAPI(
    title="AI Data Lake PoC", 
    version="1.2.0",
    description="Enterprise Multi-CSV Ingestion, SQLite Normalization, and LLM Text-to-SQL Engine"
)

# CORS configuration for local React development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
DB_PATH = "poc_database.db"

os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/static/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

ai_service = AIQueryService()

# --- Pydantic Data Contracts ---

class ChatRequest(BaseModel):
    prompt: str = Field(
        ..., 
        min_length=2, 
        max_length=500, 
        description="Natural language question to translate into SQL"
    )

class FileItem(BaseModel):
    name: str
    size_kb: float
    download_url: str

class TableResponse(BaseModel):
    table_name: str
    columns: List[str]
    rows: List[Dict[str, Any]]
    total_count: int

# --- API Endpoints ---

@app.post("/api/upload", status_code=status.HTTP_200_OK)
async def upload_and_merge(
    file1: UploadFile = File(...), 
    file2: UploadFile = File(...)
):
    """
    Validates, streams, and saves uploaded CSV files, then runs schema
    normalization, separate table storage, and unified lakehouse generation.
    """
    for uploaded_file in [file1, file2]:
        if not uploaded_file.filename.lower().endswith(".csv"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail=f"File '{uploaded_file.filename}' is not a valid CSV document."
            )

    saved_paths = []
    try:
        for uploaded_file in [file1, file2]:
            dest_path = os.path.join(UPLOAD_DIR, uploaded_file.filename)
            with open(dest_path, "wb") as buffer:
                shutil.copyfileobj(uploaded_file.file, buffer)
            saved_paths.append(dest_path)

        stats = process_and_merge_csvs(saved_paths)
        return {"message": "Files processed and indexed successfully.", "stats": stats}
    
    except ValueError as ve:
        logger.error("Schema or file validation failure: %s", str(ve))
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(ve))
    except RuntimeError as re:
        logger.error("Pipeline execution failure: %s", str(re))
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(re))
    except Exception as e:
        logger.error("Unhandled upload exception: %s", str(e))
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error processing files.")
    finally:
        for uploaded_file in [file1, file2]:
            await uploaded_file.close()


@app.get("/api/files", response_model=List[FileItem])
def get_file_list():
    """Returns metadata for all persisted artifacts stored in the uploads directory."""
    try:
        records = []
        for fname in sorted(os.listdir(UPLOAD_DIR)):
            fpath = os.path.join(UPLOAD_DIR, fname)
            if os.path.isfile(fpath):
                records.append({
                    "name": fname,
                    "size_kb": round(os.path.getsize(fpath) / 1024, 2),
                    "download_url": f"http://localhost:8000/static/uploads/{fname}"
                })
        return records
    except Exception as e:
        logger.error("Failed to read files directory: %s", str(e))
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Could not retrieve file registry.")


@app.get("/api/records")
def get_merged_records(limit: int = Query(15, ge=1, le=500)):
    """Retrieves preview rows and metadata from the unified 'merged_records' SQLite table."""
    try:
        target_db = DB_PATH if os.path.exists(DB_PATH) else os.path.join("..", DB_PATH)
        if not os.path.exists(target_db):
            return {"columns": [], "rows": [], "total_count": 0}

        with sqlite3.connect(target_db) as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='merged_records';")
            if not cursor.fetchone():
                return {"columns": [], "rows": [], "total_count": 0}

            cursor.execute("SELECT count(*) FROM merged_records;")
            total_count = cursor.fetchone()[0]

            df = pd.read_sql_query(f"SELECT * FROM merged_records LIMIT {limit};", conn)
            df = df.fillna("")

            return {
                "columns": df.columns.tolist(),
                "rows": df.to_dict(orient="records"),
                "total_count": total_count
            }
    except Exception as e:
        logger.error("Failed to read merged records: %s", str(e))
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Could not retrieve merged database records.")


@app.get("/api/table/{table_name}", response_model=TableResponse)
def get_individual_table(table_name: str, limit: int = Query(15, ge=1, le=500)):
    """
    Retrieves rows and schema directly from an individual SQLite table 
    (e.g., table_1, table_2, or merged_records).
    """
    try:
        # Enforce strict table name whitelist to prevent SQL injection
        valid_tables = ["table_1", "table_2", "merged_records"]
        if table_name not in valid_tables:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail=f"Invalid table '{table_name}'. Valid tables: {valid_tables}"
            )

        target_db = DB_PATH if os.path.exists(DB_PATH) else os.path.join("..", DB_PATH)
        if not os.path.exists(target_db):
            return TableResponse(table_name=table_name, columns=[], rows=[], total_count=0)

        with sqlite3.connect(target_db) as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name=?;", (table_name,))
            if not cursor.fetchone():
                return TableResponse(table_name=table_name, columns=[], rows=[], total_count=0)

            cursor.execute(f"SELECT count(*) FROM {table_name};")
            total_count = cursor.fetchone()[0]

            df = pd.read_sql_query(f"SELECT * FROM {table_name} LIMIT {limit};", conn)
            df = df.fillna("")

            return TableResponse(
                table_name=table_name,
                columns=df.columns.tolist(),
                rows=df.to_dict(orient="records"),
                total_count=total_count
            )
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to read table '%s': %s", table_name, str(e))
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Error accessing table '{table_name}'.")


@app.post("/api/chat")
def handle_chat_query(req: ChatRequest):
    """Converts natural language input to SQL, executes against SQLite, and returns natural language synthesis."""
    try:
        result = ai_service.execute_query(req.prompt)
        return result
    except Exception as e:
        logger.error("Chat route unhandled exception: %s", str(e))
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Inference processing failed.")
    @app.get("/")
def health_check():
    return {"status": "online", "message": "AI Data Lake API is running"}