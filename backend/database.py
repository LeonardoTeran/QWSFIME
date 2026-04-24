from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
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

# Connection String Construction
connection_url = (
    f"mssql+pyodbc://{SQL_USER}:{quote_plus(SQL_PASSWORD)}@{SQL_SERVER}/{SQL_DATABASE}"
    f"?driver={quote_plus(SQL_DRIVER)}&TrustServerCertificate=yes"
)

engine = create_engine(
    connection_url, 
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
