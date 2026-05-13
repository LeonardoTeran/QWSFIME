import os
import sys
from sqlalchemy import text, create_engine

# Agregar el directorio actual al path para importar database
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database import connection_url

def drop_everything():
    engine = create_engine(connection_url)
    with engine.connect() as conn:
        print("Dropping all tables...")
        
        # Disable all constraints
        conn.execute(text("EXEC sp_MSforeachtable 'ALTER TABLE ? NOCHECK CONSTRAINT ALL'"))
        
        # Drop all foreign keys
        print("  Dropping all foreign keys...")
        fk_res = conn.execute(text("""
            SELECT 
                OBJECT_NAME(parent_object_id) AS TableName,
                name AS ConstraintName
            FROM sys.foreign_keys
        """))
        fks = fk_res.fetchall()
        for table, fk in fks:
            print(f"    Dropping FK {fk} on {table}")
            conn.execute(text(f"ALTER TABLE [{table}] DROP CONSTRAINT [{fk}]"))
        
        # Drop all tables
        print("  Dropping all tables...")
        tab_res = conn.execute(text("SELECT name FROM sys.tables WHERE type = 'U' AND name != 'sysdiagrams'"))
        tables = tab_res.fetchall()
        for (table,) in tables:
            print(f"    Dropping table {table}")
            conn.execute(text(f"DROP TABLE [{table}]"))
        
        conn.commit()
    print("Done.")

if __name__ == "__main__":
    drop_everything()
