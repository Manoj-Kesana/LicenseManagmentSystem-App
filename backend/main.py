from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base
from routers import auth, admin_routes, customer_routes, sdk_auth, sdk_routes


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    from database import SessionLocal
    from models import User
    from auth import hash_password
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.email == "admin@example.com").first():
            admin_user = User(email="admin@example.com", password_hash=hash_password("admin123"), role="admin")
            db.add(admin_user)
            try:
                db.commit()
            except Exception:
                db.rollback()
    finally:
        db.close()
    yield


app = FastAPI(
    title="License Management System API",
    description="Comprehensive API for managing licenses, subscriptions, and customers.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(admin_routes.router)
app.include_router(customer_routes.router)
app.include_router(sdk_auth.router)
app.include_router(sdk_routes.router)


@app.get("/")
def root():
    return {"message": "License Management System API", "docs": "/docs"}
