from sqlalchemy.orm import Session
from database import engine, SessionLocal, Base
from server import UserTable, hash_password
import uuid
from datetime import datetime, timezone

def init_admin():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        admin = db.query(UserTable).filter(UserTable.email == "admin@qms.com").first()
        if not admin:
            print("Creating admin user...")
            new_user = UserTable(
                id=str(uuid.uuid4()),
                email="admin@qms.com",
                full_name="Administrator",
                role="admin",
                is_active=True,
                hashed_password=hash_password("admin123"),
                created_at=datetime.now(timezone.utc).isoformat()
            )
            db.add(new_user)
            db.commit()
            print("Admin user created successfully.")
        else:
            print("Admin user already exists.")
            # Ensure password is admin123
            admin.hashed_password = hash_password("admin123")
            db.commit()
            print("Admin password reset to admin123.")
    finally:
        db.close()

if __name__ == "__main__":
    init_admin()
