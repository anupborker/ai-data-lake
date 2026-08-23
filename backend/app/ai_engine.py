import os
import time
import sqlite3
import logging
import requests
import pandas as pd
from pathlib import Path
from typing import Dict, Any
from dotenv import load_dotenv

# Locate and load backend/.env reliably
BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(dotenv_path=BACKEND_DIR / ".env")

logger = logging.getLogger(__name__)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
MODEL_NAME = "openai/gpt-oss-120b"

class AIQueryService:
    def __init__(self, db_path: str = None):
        if db_path is None:
            self.db_path = str(BACKEND_DIR / "poc_database.db")
        else:
            self.db_path = db_path
            
        raw_key = os.getenv("GROQ_API_KEY", "")
        self.api_key = "".join(raw_key.split()).strip("'\"")

    def _get_headers(self) -> dict:
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

    def _get_schema(self) -> str:
        with sqlite3.connect(self.db_path) as conn:
            df_info = pd.read_sql_query("PRAGMA table_info(merged_records);", conn)
            if df_info.empty:
                return "Table: merged_records (no columns detected)"
            columns = ", ".join([f"{row['name']} ({row['type']})" for _, row in df_info.iterrows()])
            return f"Table name: merged_records\nColumns: {columns}"

    def _call_groq(self, messages: list) -> str:
        payload = {
            "model": MODEL_NAME,
            "messages": messages,
            "temperature": 0.1,
            "max_tokens": 1024
        }
        res = requests.post(GROQ_API_URL, headers=self._get_headers(), json=payload, timeout=30)
        
        if res.status_code != 200:
            logger.error("Groq API error (%d): %s", res.status_code, res.text)
            raise RuntimeError(f"Groq API error ({res.status_code}): {res.text}")
        
        data = res.json()
        return data["choices"][0]["message"]["content"]

    def execute_query(self, user_prompt: str) -> Dict[str, Any]:
        if not self.api_key:
            return {
                "answer": "GROQ_API_KEY is not configured.",
                "latency_ms": 0.0,
                "status": "error"
            }

        start_time = time.perf_counter()
        try:
            schema = self._get_schema()

            # Step 1: Text-to-SQL
            sql_prompt = (
                f"You are an expert SQLite database analyst. The database schema is:\n{schema}\n\n"
                f"Question: \"{user_prompt}\"\n\n"
                f"Instruction: Return ONLY the executable SQLite SQL query. "
                f"Do not write markdown formatting (no ```sql), no commentary, no quotes. Output raw SQL only."
            )
            
            sql_response = self._call_groq([{"role": "user", "content": sql_prompt}])
            raw_sql = sql_response.replace("```sql", "").replace("```", "").strip()
            logger.info("Generated SQL: %s", raw_sql)

            # Step 2: Query SQLite Database
            with sqlite3.connect(self.db_path) as conn:
                df_res = pd.read_sql_query(raw_sql, conn)
                data_records = df_res.to_dict(orient="records")

            # Step 3: Natural Language Answer Formulation
            answer_prompt = (
                f"User Question: {user_prompt}\n"
                f"SQL Executed: {raw_sql}\n"
                f"Database Output: {data_records}\n\n"
                f"Provide a clear, direct, and concise natural language summary answering the user's question."
            )
            
            final_answer = self._call_groq([{"role": "user", "content": answer_prompt}])

            latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
            return {
                "answer": final_answer.strip(),
                "latency_ms": latency_ms,
                "status": "success"
            }

        except Exception as e:
            latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
            logger.error("Query failed: %s", str(e))
            return {
                "answer": f"Error running query: {str(e)}",
                "latency_ms": latency_ms,
                "status": "error"
            }