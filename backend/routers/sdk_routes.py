from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database import get_db
from models import Customer, Subscription, SubscriptionPack
from auth import get_customer_from_api_key
from schemas import SDKSubscriptionRequest

router = APIRouter(prefix="/sdk/v1", tags=["SDK"])


def _sdk_subscription_payload(s: Subscription):
    pack = s.pack
    now = datetime.utcnow()
    is_valid = s.status == "active" and s.expires_at and s.expires_at > now
    return {
        "id": s.id,
        "pack_name": pack.name,
        "pack_sku": pack.sku,
        "price": float(pack.price),
        "status": s.status,
        "assigned_at": s.assigned_at.isoformat() + "Z" if s.assigned_at else None,
        "expires_at": s.expires_at.isoformat() + "Z" if s.expires_at else None,
        "is_valid": is_valid,
    }


@router.get("/subscription")
def sdk_get_subscription(
    customer: Customer = Depends(get_customer_from_api_key),
    db: Session = Depends(get_db),
):
    s = (
        db.query(Subscription)
        .join(Subscription.pack)
        .filter(Subscription.customer_id == customer.id, Subscription.status == "active")
        .first()
    )
    if not s:
        raise HTTPException(status_code=404, detail="No active subscription found")
    return {"success": True, "subscription": _sdk_subscription_payload(s)}


@router.post("/subscription", status_code=201)
def sdk_request_subscription(
    data: SDKSubscriptionRequest,
    customer: Customer = Depends(get_customer_from_api_key),
    db: Session = Depends(get_db),
):
    active = (
        db.query(Subscription)
        .filter(Subscription.customer_id == customer.id, Subscription.status == "active")
        .first()
    )
    if active:
        raise HTTPException(status_code=400, detail="You already have an active subscription")
    pack = db.query(SubscriptionPack).filter(
        SubscriptionPack.sku == data.pack_sku, SubscriptionPack.deleted_at.is_(None)
    ).first()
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
def sdk_deactivate_subscription(
    customer: Customer = Depends(get_customer_from_api_key),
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
def sdk_subscription_history(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    sort: str = Query("desc", regex="^(asc|desc)$"),
    customer: Customer = Depends(get_customer_from_api_key),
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
