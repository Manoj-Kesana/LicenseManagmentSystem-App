from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User, Customer, ApiKey
from auth import verify_password, create_api_key, hash_api_key
from schemas import CustomerLoginRequest

router = APIRouter(prefix="/sdk", tags=["SDK"])


@router.post("/auth/login")
def sdk_login(data: CustomerLoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email, User.role == "customer").first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    customer = db.query(Customer).filter(Customer.user_id == user.id, Customer.deleted_at.is_(None)).first()
    if not customer:
        raise HTTPException(status_code=401, detail="Customer profile not found")
    api_key_raw = create_api_key()
    api_key_row = ApiKey(customer_id=customer.id, key_hash=hash_api_key(api_key_raw))
    db.add(api_key_row)
    db.commit()
    return {
        "success": True,
        "api_key": api_key_raw,
        "token": None,
        "name": customer.name,
        "phone": customer.phone or "",
        "expires_in": 3600,
    }
