from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database import get_db
from models import Customer, Subscription, SubscriptionPack
from auth import get_customer_from_jwt
from schemas import SubscriptionRequest

router = APIRouter(prefix="/api/v1/customer", tags=["Customer"])


@router.get("/packs")
def list_packs_for_customer(
    customer: Customer = Depends(get_customer_from_jwt),
    db: Session = Depends(get_db),
):
    """List available subscription packs (for request dropdown)."""
    from models import SubscriptionPack
    packs = db.query(SubscriptionPack).filter(SubscriptionPack.deleted_at.is_(None)).all()
    return {
        "success": True,
        "packs": [
            {"id": p.id, "name": p.name, "sku": p.sku, "price": float(p.price), "validity_months": p.validity_months}
            for p in packs
        ],
    }


def _subscription_payload(s: Subscription):
    pack = s.pack
    now = datetime.utcnow()
    is_valid = s.status == "active" and s.expires_at and s.expires_at > now
    return {
        "id": s.id,
        "pack": {
            "name": pack.name,
            "sku": pack.sku,
            "price": float(pack.price),
            "validity_months": pack.validity_months,
        },
        "status": s.status,
        "assigned_at": s.assigned_at.isoformat() + "Z" if s.assigned_at else None,
        "expires_at": s.expires_at.isoformat() + "Z" if s.expires_at else None,
        "is_valid": is_valid,
    }


@router.get("/subscription")
def get_my_subscription(
    customer: Customer = Depends(get_customer_from_jwt),
    db: Session = Depends(get_db),
):
    s = (
        db.query(Subscription)
        .join(Subscription.pack)
        .filter(Subscription.customer_id == customer.id)
        .filter(Subscription.status == "active")
        .first()
    )
    if not s:
        raise HTTPException(status_code=404, detail="No active subscription found")
    return {"success": True, "subscription": _subscription_payload(s)}


@router.post("/subscription", status_code=201)
def request_subscription(
    data: SubscriptionRequest,
    customer: Customer = Depends(get_customer_from_jwt),
    db: Session = Depends(get_db),
):
    active = (
        db.query(Subscription)
        .filter(Subscription.customer_id == customer.id, Subscription.status == "active")
        .first()
    )
    if active:
        raise HTTPException(status_code=400, detail="You already have an active subscription")
    pack = db.query(SubscriptionPack).filter(SubscriptionPack.sku == data.sku, SubscriptionPack.deleted_at.is_(None)).first()
    if not pack:
        raise HTTPException(status_code=400, detail="Invalid pack SKU")
    s = Subscription(customer_id=customer.id, pack_id=pack.id, status="requested")
    db.add(s)
    db.commit()
    db.refresh(s)
    return {
        "success": True,
        "message": "Subscription request submitted successfully",
        "subscription": {
            "id": s.id,
            "status": s.status,
            "requested_at": s.requested_at.isoformat() + "Z" if s.requested_at else None,
        },
    }


@router.delete("/subscription")
def deactivate_subscription(
    customer: Customer = Depends(get_customer_from_jwt),
    db: Session = Depends(get_db),
):
    s = (
        db.query(Subscription)
        .filter(Subscription.customer_id == customer.id, Subscription.status == "active")
        .first()
    )
    if not s:
        raise HTTPException(status_code=404, detail="No active subscription found")
    s.status = "inactive"
    s.deactivated_at = datetime.utcnow()
    db.commit()
    return {
        "success": True,
        "message": "Subscription deactivated successfully",
        "deactivated_at": s.deactivated_at.isoformat() + "Z",
    }


@router.get("/subscription-history")
def get_subscription_history(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    sort: str = Query("desc", regex="^(asc|desc)$"),
    customer: Customer = Depends(get_customer_from_jwt),
    db: Session = Depends(get_db),
):
    q = (
        db.query(Subscription)
        .join(Subscription.pack)
        .filter(Subscription.customer_id == customer.id)
    )
    order_col = Subscription.requested_at.desc() if sort == "desc" else Subscription.requested_at.asc()
    total = q.count()
    items = q.order_by(order_col).offset((page - 1) * limit).limit(limit).all()
    history = [
        {
            "id": s.id,
            "pack_name": s.pack.name,
            "status": s.status,
            "assigned_at": s.assigned_at.isoformat() + "Z" if s.assigned_at else None,
            "expires_at": s.expires_at.isoformat() + "Z" if s.expires_at else None,
        }
        for s in items
    ]
    return {
        "success": True,
        "history": history,
        "pagination": {"page": page, "limit": limit, "total": total},
    }
