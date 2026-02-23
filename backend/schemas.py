from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr


# Auth
class AdminLoginRequest(BaseModel):
    email: str
    password: str


class CustomerLoginRequest(BaseModel):
    email: EmailStr
    password: str


class CustomerSignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: str


# Customer
class CustomerBase(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None


class CustomerCreateRequest(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    password: Optional[str] = None  # If omitted, random password (customer cannot login until reset)


class CustomerUpdateRequest(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None


class CustomerResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Subscription pack
class SubscriptionPackBase(BaseModel):
    name: str
    description: Optional[str] = None
    sku: str
    price: float
    validity_months: int


class SubscriptionPackCreateRequest(BaseModel):
    name: str
    description: Optional[str] = None
    sku: str
    price: float
    validity_months: int


class SubscriptionPackUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    sku: Optional[str] = None
    price: Optional[float] = None
    validity_months: Optional[int] = None


class SubscriptionPackResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    sku: str
    price: float
    validity_months: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Subscription
class SubscriptionRequest(BaseModel):
    sku: str


class AssignSubscriptionRequest(BaseModel):
    pack_id: int


class SubscriptionResponse(BaseModel):
    id: int
    customer_id: int
    pack_id: int
    status: str
    pack_name: Optional[str] = None
    pack_sku: Optional[str] = None
    price: Optional[float] = None
    validity_months: Optional[int] = None
    requested_at: Optional[datetime] = None
    approved_at: Optional[datetime] = None
    assigned_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    deactivated_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# SDK
class SDKSubscriptionRequest(BaseModel):
    pack_sku: str
