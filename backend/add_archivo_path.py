import os
from sqlalchemy import create_engine, text
from urllib.parse import quote_plus
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# SQL Server Configuration
SQL_SERVER = os.getenv("SQL_SERVER", "MXMY2SQL01")
SQL_DATABASE = os.getenv("SQL_DATABASE", "QualityWeb360")
SQL_USER = os.getenv("SQL_USER", "FISADMIN")
SQL_PASSWORD = os.getenv("SQL_PASSWORD", "methodeadmin10")
SQL_DRIVER = os.getenv("SQL_DRIVER", "ODBC Driver 17 for SQL Server")

connection_url = (
    f"mssql+pyodbc://{SQL_USER}:{quote_plus(SQL_PASSWORD)}@{SQL_SERVER}/{SQL_DATABASE}"
    f"?driver={quote_plus(SQL_DRIVER)}&TrustServerCertificate=yes"
)

engine = create_engine(connection_url)

tables = ["Documents", "CAPAs", "Risks", "Audits", "Requisitions", "Evaluations", "Complaints", "Suppliers"]

with engine.connect() as conn:
    for table in tables:
        print(f"Updating table {table}...")
        try:
            conn.execute(text(f"ALTER TABLE {table} ADD archivo_path NVARCHAR(MAX) NULL"))
            print(f"  Added archivo_path to {table}")
        except Exception as e:
            print(f"  archivo_path already exists or error in {table}: {e}")
            
    conn.commit()
print("Migration completed.")
