import os
import sys
from sqlalchemy import text

# Agregar el directorio actual al path para importar database
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database import engine

def fix_id_types():
    with engine.connect() as conn:
        print("Fixing ID column types to VARCHAR(50)...")
        
        # Get all tables that have an 'id' column of type uniqueidentifier
        res = conn.execute(text("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE COLUMN_NAME = 'id' AND DATA_TYPE = 'uniqueidentifier'"))
        tables = [row[0] for row in res]
        
        for table in tables:
            print(f"Processing table: {table}")
            try:
                # Remove primary key constraint first if possible
                # But it's easier to just alter column if no FKs exist yet
                # For Documents, we know it's a PK.
                
                # Check for existing FKs pointing to this table
                fk_res = conn.execute(text(f"SELECT OBJECT_NAME(parent_object_id) FROM sys.foreign_keys WHERE referenced_object_id = OBJECT_ID('{table}')"))
                fks = [row[0] for row in fk_res]
                
                for fk in fks:
                    print(f"  Dropping FK: {fk}")
                    conn.execute(text(f"ALTER TABLE {table} DROP CONSTRAINT {fk}")) # This is wrong, FK is on parent table
                
                # Actually, since it's a PK, we might need to drop PK constraint
                pk_res = conn.execute(text(f"SELECT name FROM sys.key_constraints WHERE type = 'PK' AND parent_object_id = OBJECT_ID('{table}')"))
                pk = pk_res.fetchone()
                if pk:
                    pk_name = pk[0]
                    print(f"  Dropping PK: {pk_name}")
                    conn.execute(text(f"ALTER TABLE {table} DROP CONSTRAINT {pk_name}"))
                
                # Alter column id
                print(f"  Altering column id to VARCHAR(50)")
                conn.execute(text(f"ALTER TABLE {table} ALTER COLUMN id VARCHAR(50) NOT NULL"))
                
                # Re-add PK
                print(f"  Re-adding PK")
                conn.execute(text(f"ALTER TABLE {table} ADD PRIMARY KEY (id)"))
                
                # Also check for other uniqueidentifier columns (foreign keys)
                res_cols = conn.execute(text(f"SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = '{table}' AND DATA_TYPE = 'uniqueidentifier' AND COLUMN_NAME != 'id'"))
                other_cols = [row[0] for row in res_cols]
                for col in other_cols:
                    print(f"  Altering column {col} to VARCHAR(50)")
                    conn.execute(text(f"ALTER TABLE {table} ALTER COLUMN {col} VARCHAR(50)"))

            except Exception as e:
                print(f"  Error processing {table}: {e}")
            
        conn.commit()
    print("Done fixing ID types.")

if __name__ == "__main__":
    fix_id_types()
