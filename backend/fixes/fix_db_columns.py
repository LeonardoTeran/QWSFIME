import os
import sys
from sqlalchemy import text

# Agregar el directorio actual al path para importar database
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database import engine

def fix_db_columns():
    with engine.connect() as conn:
        print("Fixing database columns...")
        
        # Add descripcion to Documents
        try:
            conn.execute(text("ALTER TABLE Documents ADD descripcion TEXT"))
            print("Added descripcion to Documents")
        except Exception as e:
            print(f"Documents.descripcion check: {e}")
            
        # Add file columns to CAPAs
        try:
            conn.execute(text("ALTER TABLE CAPAs ADD archivo_url VARCHAR(255)"))
            conn.execute(text("ALTER TABLE CAPAs ADD archivo_nombre VARCHAR(255)"))
            print("Added file columns to CAPAs")
        except Exception as e:
            print(f"CAPAs file columns check: {e}")
            
        # Add file columns to Risks
        try:
            conn.execute(text("ALTER TABLE Risks ADD archivo_url VARCHAR(255)"))
            conn.execute(text("ALTER TABLE Risks ADD archivo_nombre VARCHAR(255)"))
            print("Added file columns to Risks")
        except Exception as e:
            print(f"Risks file columns check: {e}")
            
        # Add file columns to Audits
        try:
            conn.execute(text("ALTER TABLE Audits ADD archivo_url VARCHAR(255)"))
            conn.execute(text("ALTER TABLE Audits ADD archivo_nombre VARCHAR(255)"))
            print("Added file columns to Audits")
        except Exception as e:
            print(f"Audits file columns check: {e}")
            
        conn.commit()
    print("Done fixing columns.")

if __name__ == "__main__":
    fix_db_columns()
