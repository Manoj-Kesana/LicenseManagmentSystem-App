from datetime import datetime
from typing import Optional
import secrets
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, or_

from database import get_db
from models import User, Customer, SubscriptionPack, Subscription
from auth import require_admin, get_current_user_jwt
from schemas import (
    CustomerCreateRequest, CustomerUpdateRequest, CustomerResponse,
    SubscriptionPackCreateRequest, SubscriptionPackUpdateRequest, SubscriptionPackResponse,
    AssignSubscriptionRequest,
)

router = APIRouter(prefix="/api/v1/admin", tags=["Admin"])


# Dashboard
@router.get("/dashboard")
def get_dashboard(
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    total_customers = db.query(Customer).filter(Customer.deleted_at.is_(None)).count()
    active_subscriptions = db.query(Subscription).filter(Subscription.status == "active").count()
    pending_requests = db.query(Subscription).filter(Subscription.status == "requested").count()
    total_revenue = db.query(func.coalesce(func.sum(SubscriptionPack.price), 0)).join(
        Subscription, Subscription.pack_id == SubscriptionPack.id
    ).filter(Subscription.status.in_(["active", "inactive", "expired"])).scalar() or 0
    recent = (
        db.query(Subscription)
        .join(Subscription.pack)
        .join(Subscription.customer)
        .filter(Customer.deleted_at.is_(None))
        .order_by(Subscription.updated_at.desc())
        .limit(10)
        .all()
    )
    recent_activities = [
        {
            "type": "subscription_" + s.status,
            "customer": s.customer.name,
            "pack": s.pack.name,
            "timestamp": s.updated_at.isoformat() + "Z" if s.updated_at else None,
        }
        for s in recent
    ]
    return {
        "success": True,
        "data": {
            "total_customers": total_customers,
            "active_subscriptions": active_subscriptions,
            "pending_requests": pending_requests,
            "total_revenue": float(total_revenue),
            "recent_activities": recent_activities,
        },
    }


# Customers
@router.get("/customers", response_model=dict)
def list_customers(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = db.query(Customer).join(User, Customer.user_id == User.id).filter(Customer.deleted_at.is_(None))
    if search:
        q = q.filter(
            or_(
                Customer.name.ilike(f"%{search}%"),
                User.email.ilike(f"%{search}%"),
                Customer.phone.ilike(f"%{search}%"),
            )
        )
    total = q.count()
    items = q.offset((page - 1) * limit).limit(limit).all()
    customers = []
    for c in items:
        customers.append({
            "id": c.id,
            "name": c.name,
            "email": c.user.email,
            "phone": c.phone,
            "created_at": c.created_at.isoformat() if c.created_at else None,
            "updated_at": c.updated_at.isoformat() if c.updated_at else None,
        })
    return {
        "success": True,
        "customers": customers,
        "pagination": {"page": page, "limit": limit, "total": total},
    }


@router.post("/customers", status_code=201)
def create_customer(
    data: CustomerCreateRequest,
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    from auth import hash_password
    pw = data.password if data.password else secrets.token_urlsafe(16)
    u = User(email=data.email, password_hash=hash_password(pw), role="customer")
    db.add(u)
    db.commit()
    db.refresh(u)
    c = Customer(user_id=u.id, name=data.name, phone=data.phone)
    db.add(c)
    db.commit()
    db.refresh(c)
    return {
        "success": True,
        "customer": {
            "id": c.id,
            "name": c.name,
            "email": u.email,
            "phone": c.phone,
            "created_at": c.created_at.isoformat() if c.created_at else None,
            "updated_at": c.updated_at.isoformat() if c.updated_at else None,
        },
    }


import secrets


@router.get("/customers/{customer_id}")
def get_customer(
    customer_id: int,
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    c = db.query(Customer).join(User, Customer.user_id == User.id).filter(Customer.id == customer_id, Customer.deleted_at.is_(None)).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    return {
        "success": True,
        "customer": {
            "id": c.id,
            "name": c.name,
            "email": c.user.email,
            "phone": c.phone,
            "created_at": c.created_at.isoformat() if c.created_at else None,
            "updated_at": c.updated_at.isoformat() if c.updated_at else None,
        },
    }


@router.put("/customers/{customer_id}")
def update_customer(
    customer_id: int,
    data: CustomerUpdateRequest,
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    c = db.query(Customer).filter(Customer.id == customer_id, Customer.deleted_at.is_(None)).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    if data.name is not None:
        c.name = data.name
    if data.phone is not None:
        c.phone = data.phone
    db.commit()
    db.refresh(c)
    return {
        "success": True,
        "customer": {
            "id": c.id,
            "name": c.name,
            "email": c.user.email,
            "phone": c.phone,
            "created_at": c.created_at.isoformat() if c.created_at else None,
            "updated_at": c.updated_at.isoformat() if c.updated_at else None,
        },
    }


@router.delete("/customers/{customer_id}")
def delete_customer(
    customer_id: int,
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    c = db.query(Customer).filter(Customer.id == customer_id, Customer.deleted_at.is_(None)).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    c.deleted_at = datetime.utcnow()
    db.commit()
    return {"success": True, "message": "Customer deleted successfully"}


# Subscription packs
@router.get("/subscription-packs", response_model=dict)
def list_packs(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = db.query(SubscriptionPack).filter(SubscriptionPack.deleted_at.is_(None))
    total = q.count()
    items = q.offset((page - 1) * limit).limit(limit).all()
    packs = [
        {
            "id": p.id,
            "name": p.name,
            "description": p.description,
            "sku": p.sku,
            "price": float(p.price),
            "validity_months": p.validity_months,
            "created_at": p.created_at.isoformat() if p.created_at else None,
            "updated_at": p.updated_at.isoformat() if p.updated_at else None,
        }
        for p in items
    ]
    return {"success": True, "packs": packs, "pagination": {"page": page, "limit": limit, "total": total}}


@router.post("/subscription-packs", status_code=201)
def create_pack(
    data: SubscriptionPackCreateRequest,
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if db.query(SubscriptionPack).filter(SubscriptionPack.sku == data.sku).first():
        raise HTTPException(status_code=400, detail="SKU already exists")
    if not 1 <= data.validity_months <= 12:
        raise HTTPException(status_code=400, detail="validity_months must be between 1 and 12")
    p = SubscriptionPack(
        name=data.name,
        description=data.description,
        sku=data.sku,
        price=data.price,
        validity_months=data.validity_months,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return {
        "success": True,
        "pack": {
            "id": p.id,
            "name": p.name,
            "description": p.description,
            "sku": p.sku,
            "price": float(p.price),
            "validity_months": p.validity_months,
            "created_at": p.created_at.isoformat() if p.created_at else None,
            "updated_at": p.updated_at.isoformat() if p.updated_at else None,
        },
    }


@router.put("/subscription-packs/{pack_id}")
def update_pack(
    pack_id: int,
    data: SubscriptionPackUpdateRequest,
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    p = db.query(SubscriptionPack).filter(SubscriptionPack.id == pack_id, SubscriptionPack.deleted_at.is_(None)).first()
    if not p:
        raise HTTPException(status_code=404, detail="Pack not found")
    if data.name is not None:
        p.name = data.name
    if data.description is not None:
        p.description = data.description
    if data.sku is not None:
        if db.query(SubscriptionPack).filter(SubscriptionPack.sku == data.sku, SubscriptionPack.id != pack_id).first():
            raise HTTPException(status_code=400, detail="SKU already exists")
        p.sku = data.sku
    if data.price is not None:
        p.price = data.price
    if data.validity_months is not None:
        if not 1 <= data.validity_months <= 12:
            raise HTTPException(status_code=400, detail="validity_months must be between 1 and 12")
        p.validity_months = data.validity_months
    db.commit()
    db.refresh(p)
    return {
        "success": True,
        "pack": {
            "id": p.id,
            "name": p.name,
            "description": p.description,
            "sku": p.sku,
            "price": float(p.price),
            "validity_months": p.validity_months,
            "created_at": p.created_at.isoformat() if p.created_at else None,
            "updated_at": p.updated_at.isoformat() if p.updated_at else None,
        },
    }


@router.delete("/subscription-packs/{pack_id}")
def delete_pack(
    pack_id: int,
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    p = db.query(SubscriptionPack).filter(SubscriptionPack.id == pack_id, SubscriptionPack.deleted_at.is_(None)).first()
    if not p:
        raise HTTPException(status_code=404, detail="Pack not found")
    p.deleted_at = datetime.utcnow()
    db.commit()
    return {"success": True, "message": "Pack deleted successfully"}


# Subscriptions list and approve
@router.get("/subscriptions", response_model=dict)
def list_subscriptions(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    status: Optional[str] = Query(None),
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = (
        db.query(Subscription)
        .join(Subscription.pack)
        .join(Subscription.customer)
        .filter(Customer.deleted_at.is_(None))
    )
    if status:
        q = q.filter(Subscription.status == status)
    total = q.count()
    items = q.offset((page - 1) * limit).limit(limit).all()
    subs = []
    for s in items:
        subs.append({
            "id": s.id,
            "customer_id": s.customer_id,
            "pack_id": s.pack_id,
            "status": s.status,
            "pack_name": s.pack.name,
            "pack_sku": s.pack.sku,
            "price": float(s.pack.price),
            "validity_months": s.pack.validity_months,
            "requested_at": s.requested_at.isoformat() if s.requested_at else None,
            "approved_at": s.approved_at.isoformat() if s.approved_at else None,
            "assigned_at": s.assigned_at.isoformat() if s.assigned_at else None,
            "expires_at": s.expires_at.isoformat() if s.expires_at else None,
            "deactivated_at": s.deactivated_at.isoformat() if s.deactivated_at else None,
            "created_at": s.created_at.isoformat() if s.created_at else None,
            "updated_at": s.updated_at.isoformat() if s.updated_at else None,
        })
    return {"success": True, "subscriptions": subs, "pagination": {"page": page, "limit": limit, "total": total}}


@router.post("/subscriptions/{subscription_id}/approve")
def approve_subscription(
    subscription_id: int,
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    s = db.query(Subscription).filter(Subscription.id == subscription_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Subscription not found")
    if s.status != "requested":
        raise HTTPException(status_code=400, detail="Only requested subscriptions can be approved")
    s.status = "approved"
    s.approved_at = datetime.utcnow()
    db.commit()
    return {"success": True, "message": "Subscription approved successfully"}


@router.post("/subscriptions/{subscription_id}/activate")
def activate_subscription(
    subscription_id: int,
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    from datetime import timedelta
    s = db.query(Subscription).filter(Subscription.id == subscription_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Subscription not found")
    if s.status != "approved":
        raise HTTPException(status_code=400, detail="Only approved subscriptions can be activated")
    pack = db.query(SubscriptionPack).filter(SubscriptionPack.id == s.pack_id).first()
    if not pack:
        raise HTTPException(status_code=404, detail="Pack not found")
    now = datetime.utcnow()
    s.status = "active"
    s.assigned_at = now
    s.expires_at = now + timedelta(days=pack.validity_months * 30)
    db.commit()
    return {"success": True, "message": "Subscription activated successfully"}


def _activate_subscription(db: Session, customer_id: int, pack_id: int) -> Subscription:
    from datetime import timedelta
    pack = db.query(SubscriptionPack).filter(SubscriptionPack.id == pack_id, SubscriptionPack.deleted_at.is_(None)).first()
    if not pack:
        raise HTTPException(status_code=404, detail="Pack not found")
    now = datetime.utcnow()
    expires = now + timedelta(days=pack.validity_months * 30)
    active = (
        db.query(Subscription)
        .filter(Subscription.customer_id == customer_id, Subscription.status == "active")
        .first()
    )
    if active:
        raise HTTPException(status_code=400, detail="Customer already has an active subscription")
    sub = Subscription(
        customer_id=customer_id,
        pack_id=pack_id,
        status="active",
        approved_at=now,
        assigned_at=now,
        expires_at=expires,
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub


@router.post("/customers/{customer_id}/assign-subscription")
def assign_subscription(
    customer_id: int,
    data: AssignSubscriptionRequest,
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    c = db.query(Customer).filter(Customer.id == customer_id, Customer.deleted_at.is_(None)).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    _activate_subscription(db, customer_id, data.pack_id)
    return {"success": True, "message": "Subscription assigned successfully"}


@router.delete("/customers/{customer_id}/subscription/{subscription_id}")
def unassign_subscription(
    customer_id: int,
    subscription_id: int,
    user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    s = (
        db.query(Subscription)
        .filter(
            Subscription.id == subscription_id,
            Subscription.customer_id == customer_id,
        )
        .first()
    )
    if not s:
        raise HTTPException(status_code=404, detail="Subscription not found")
    if s.status == "active":
        s.status = "inactive"
        s.deactivated_at = datetime.utcnow()
    db.commit()
    return {"success": True, "message": "Subscription unassigned successfully"}
