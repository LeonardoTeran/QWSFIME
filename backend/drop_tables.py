import os
import sys
from sqlalchemy import text

# Agregar el directorio actual al path para importar database
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database import engine

def drop_all_tables():
    with engine.connect() as conn:
        print("Dropping all tables to fix schema mismatch...")
        
        # Disable all constraints first
        conn.execute(text("EXEC sp_MSforeachtable 'ALTER TABLE ? NOCHECK CONSTRAINT ALL'"))
        
        # Get all tables
        res = conn.execute(text("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME != 'sysdiagrams'"))
        tables = [row[0] for row in res.fetchall()]
        
        # Drop all tables
        for table in tables:
            print(f"Dropping table: {table}")
            try:
                conn.execute(text(f"DROP TABLE [{table}]"))
            except Exception as e:
                # If it fails due to FK, we might need to drop FKs first
                print(f"  Failed to drop {table} directly, trying to drop constraints first...")
                try:
                    # Drop all FKs pointing to or from this table
                    fk_res = conn.execute(text(f"SELECT name, OBJECT_NAME(parent_object_id) as parent_table FROM sys.foreign_keys WHERE referenced_object_id = OBJECT_ID('{table}') OR parent_object_id = OBJECT_ID('{table}')"))
                    fks = fk_res.fetchall()
                    for fk_name, parent_table in fks:
                        print(f"    Dropping FK: {fk_name} on {parent_table}")
                        conn.execute(text(f"ALTER TABLE [{parent_table}] DROP CONSTRAINT [{fk_name}]"))
                    
                    conn.execute(text(f"DROP TABLE [{table}]"))
                except Exception as e2:
                    print(f"  Final failure for {table}: {e2}")
        
        conn.commit()
    print("Done dropping tables.")

if __name__ == "__main__":
    drop_all_tables()
