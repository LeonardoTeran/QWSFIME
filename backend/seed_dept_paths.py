import os
import sys
from pathlib import Path

# Agregar el directorio actual al path para importar database
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database import SessionLocal, engine
from server import DepartmentPathTable, ProcessTable

def seed_paths():
    db = SessionLocal()

    # Rutas por defecto
    backend_dir = Path(os.path.dirname(os.path.abspath(__file__)))
    uploads_dir = backend_dir / "uploads"
    
    depts = [
        {"departamento": "Calidad", "path": str(uploads_dir / "calidad")},
        {"departamento": "Producción", "path": str(uploads_dir / "produccion")},
        {"departamento": "Produccion", "path": str(uploads_dir / "produccion")},
        {"departamento": "Recursos Humanos", "path": str(uploads_dir / "rh")},
        {"departamento": "RH", "path": str(uploads_dir / "rh")},
        {"departamento": "Mantenimiento", "path": str(uploads_dir / "mantenimiento")},
        {"departamento": "IT", "path": str(uploads_dir / "it")},
        {"departamento": "Sistemas", "path": str(uploads_dir / "it")},
        {"departamento": "Ingeniería", "path": str(uploads_dir / "ingenieria")},
        {"departamento": "Ingenieria", "path": str(uploads_dir / "ingenieria")},
        {"departamento": "Administración", "path": str(uploads_dir / "administracion")},
        {"departamento": "Administracion", "path": str(uploads_dir / "administracion")},
    ]

    print("Checking/Creating DepartmentPaths table...")
    # Solo crear la tabla específica para evitar errores con otras tablas existentes
    try:
        DepartmentPathTable.__table__.create(bind=engine, checkfirst=True)
    except Exception as e:
        print(f"Note: Table creation check had issues: {e}")
    
    print("Seeding department paths...")
    for dept_data in depts:
        # Crear directorio físico
        try:
            Path(dept_data["path"]).mkdir(parents=True, exist_ok=True)
        except:
            pass
        
        # Verificar si ya existe en BD
        try:
            exists = db.query(DepartmentPathTable).filter(DepartmentPathTable.departamento == dept_data["departamento"]).first()
            if not exists:
                new_dept = DepartmentPathTable(**dept_data)
                db.add(new_dept)
                print(f"Added {dept_data['departamento']} -> {dept_data['path']}")
            else:
                print(f"{dept_data['departamento']} already exists.")
        except Exception as e:
            print(f"Error seeding {dept_data['departamento']}: {e}")
    
    try:
        db.commit()
    except Exception as e:
        print(f"Error committing changes: {e}")
    finally:
        db.close()
    print("Department paths seeding finished.")


def seed_processes():
    """Catálogo de procesos SGC para dropdowns (documentos, riesgos, auditorías)."""
    db = SessionLocal()
    processes = [
        "Control de Calidad",
        "Control de Documentos",
        "Auditorías",
        "Acciones Correctivas (CAPA)",
        "Gestión de Riesgos",
        #"Recursos Humanos",
        "Mantenimiento",
        #"Administración y Finanzas",
        #"Compras y Logística",
    ]

    print("Checking/Creating Processes table...")
    try:
        ProcessTable.__table__.create(bind=engine, checkfirst=True)
    except Exception as e:
        print(f"Note: Table creation check for Processes had issues: {e}")

    print("Seeding processes...")
    for proc_name in processes:
        try:
            exists = db.query(ProcessTable).filter(ProcessTable.nombre == proc_name).first()
            if not exists:
                db.add(ProcessTable(nombre=proc_name))
                print(f"Added Process -> {proc_name}")
            else:
                print(f"Process {proc_name} already exists.")
        except Exception as e:
            print(f"Error seeding process {proc_name}: {e}")

    try:
        db.commit()
    except Exception as e:
        print(f"Error committing processes: {e}")
    finally:
        db.close()
    print("Processes seeding finished.")


if __name__ == "__main__":
    seed_paths()
    seed_processes()
