from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import User, Customer
from schemas import AdminLoginRequest, CustomerLoginRequest, CustomerSignupRequest
from auth import hash_password, verify_password, create_jwt

router = APIRouter()


@router.post("/admin/login")
def admin_login(data: AdminLoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email, User.role == "admin").first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_jwt({"sub": str(user.id), "role": "admin"})
    return {
        "success": True,
        "token": token,
        "email": user.email,
        "expires_in": 3600,
    }


@router.post("/customer/login")
def customer_login(data: CustomerLoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email, User.role == "customer").first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    customer = db.query(Customer).filter(Customer.user_id == user.id, Customer.deleted_at.is_(None)).first()
    if not customer:
        raise HTTPException(status_code=401, detail="Customer profile not found")
    token = create_jwt({"sub": str(user.id), "role": "customer"})
    return {
        "success": True,
        "token": token,
        "name": customer.name,
        "phone": customer.phone or "",
        "expires_in": 3600,
    }


@router.post("/customer/signup", status_code=201)
def customer_signup(data: CustomerSignupRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        role="customer",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    customer = Customer(user_id=user.id, name=data.name, phone=data.phone)
    db.add(customer)
    db.commit()
    db.refresh(customer)
    token = create_jwt({"sub": str(user.id), "role": "customer"})
    return {
        "success": True,
        "message": "Account created successfully",
        "token": token,
        "name": customer.name,
        "phone": customer.phone or "",
        "expires_in": 3600,
    }
