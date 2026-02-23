from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
import bcrypt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials, APIKeyHeader
from sqlalchemy.orm import Session
import hashlib
import secrets

from config import settings
from database import get_db
from models import User, Customer, ApiKey

bearer_scheme = HTTPBearer(auto_error=False)
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_jwt(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(seconds=settings.jwt_expire_seconds)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_jwt(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except JWTError:
        return None


def create_api_key() -> str:
    raw = settings.api_key_prefix + secrets.token_hex(16)
    return raw


def hash_api_key(key: str) -> str:
    return hashlib.sha256(key.encode()).hexdigest()


def get_current_user_jwt(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_jwt(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def require_admin(user: User = Depends(get_current_user_jwt)) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


def require_customer(user: User = Depends(get_current_user_jwt)) -> User:
    if user.role != "customer":
        raise HTTPException(status_code=403, detail="Customer access required")
    return user


def get_customer_from_jwt(user: User = Depends(require_customer), db: Session = Depends(get_db)) -> Customer:
    customer = db.query(Customer).filter(Customer.user_id == user.id, Customer.deleted_at.is_(None)).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer profile not found")
    return customer


def get_customer_from_api_key(
    api_key: Optional[str] = Depends(api_key_header),
    db: Session = Depends(get_db),
) -> Customer:
    if not api_key or not api_key.startswith(settings.api_key_prefix):
        raise HTTPException(status_code=401, detail="Invalid or missing API key")
    key_hash = hash_api_key(api_key)
    api_key_row = db.query(ApiKey).filter(ApiKey.key_hash == key_hash).first()
    if not api_key_row:
        raise HTTPException(status_code=401, detail="Invalid API key")
    customer = db.query(Customer).filter(
        Customer.id == api_key_row.customer_id,
        Customer.deleted_at.is_(None),
    ).first()
    if not customer:
        raise HTTPException(status_code=401, detail="Customer not found")
    return customer
