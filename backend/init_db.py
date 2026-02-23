"""Create tables and optional seed. Run from backend dir: python init_db.py"""
from database import engine, SessionLocal
from models import Base, User
from auth import hash_password

def init():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.role == "admin").first():
            db.add(User(email="admin@example.com", password_hash=hash_password("admin123"), role="admin"))
            db.commit()
            print("Created admin user: admin@example.com / admin123")
    finally:
        db.close()

if __name__ == "__main__":
    init()
