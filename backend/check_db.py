import pyodbc

conn = pyodbc.connect(
    "DRIVER={ODBC Driver 17 for SQL Server};"
    "SERVER=MXMY2SQL01;"
    "DATABASE=QualityWeb360;"
    "UID=FISADMIN;"
    "PWD=methodeadmin10;"
    "TrustServerCertificate=yes"
)
cursor = conn.cursor()

# Obtener todas las tablas
cursor.execute("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE='BASE TABLE' ORDER BY TABLE_NAME")
tables = [row[0] for row in cursor.fetchall()]
print("=== TABLAS EXISTENTES ===")
for t in tables:
    print(f"  {t}")

print()

# Obtener columnas de cada tabla
for table in tables:
    cursor.execute(
        "SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, IS_NULLABLE "
        "FROM INFORMATION_SCHEMA.COLUMNS "
        f"WHERE TABLE_NAME='{table}' ORDER BY ORDINAL_POSITION"
    )
    cols = cursor.fetchall()
    print(f"--- {table} ---")
    for col in cols:
        length = f"({col[2]})" if col[2] else ""
        nullable = "NULL" if col[3] == "YES" else "NOT NULL"
        print(f"  {col[0]}: {col[1]}{length} {nullable}")
    print()

conn.close()
print("Conexion cerrada correctamente.")
