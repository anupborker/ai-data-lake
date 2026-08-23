import os
import sqlite3
import requests
from dotenv import load_dotenv

load_dotenv()

print("--- 1. CHECKING ENVIRONMENT VARIABLES ---")
groq_key = os.getenv("GROQ_API_KEY", "").strip()
openrouter_key = os.getenv("OPENROUTER_API_KEY", "").strip()

print(f"GROQ_API_KEY present: {bool(groq_key)} (Length: {len(groq_key)})")
print(f"OPENROUTER_API_KEY present: {bool(openrouter_key)} (Length: {len(openrouter_key)})")

print("\n--- 2. CHECKING LOCAL DATABASE ---")
db_path = "../poc_database.db"
if not os.path.exists(db_path):
    print(f"[FAIL] Database file '{db_path}' does not exist.")
else:
    with sqlite3.connect(db_path) as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = cursor.fetchall()
        print(f"[SUCCESS] Connected! Available tables: {tables}")
        
        if ('merged_records',) in tables:
            cursor.execute("SELECT count(*) FROM merged_records;")
            count = cursor.fetchone()[0]
            print(f"[SUCCESS] Table 'merged_records' contains {count} rows.")
        else:
            print("[FAIL] 'merged_records' table is missing. Run ingest/merge step first.")

print("\n--- 3. TESTING GROQ API CALL ---")
if groq_key:
    headers = {"Authorization": f"Bearer {groq_key}", "Content-Type": "application/json"}
    payload = {
        "model": "openai/gpt-oss-120b",
        "messages": [{"role": "user", "content": "Say: Groq is working!"}]
    }
    try:
        r = requests.post("https://api.groq.com/openai/v1/chat/completions", headers=headers, json=payload, timeout=10)
        print(f"Status Code: {r.status_code}")
        if r.status_code == 200:
            print(f"[SUCCESS] Model Output: {r.json()['choices'][0]['message']['content']}")
        else:
            print(f"[FAIL] API Response: {r.text}")
    except Exception as e:
        print(f"[FAIL] Network Error: {e}")
else:
    print("[SKIP] No GROQ_API_KEY to test.")