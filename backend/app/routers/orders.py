from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import date
from ..database import get_db
from ..models import Order, Customer, UserRole, User, OrderStatus
from ..schemas import OrderOut, OrderStatusUpdate
from ..auth import get_current_user, require_roles
from ..services import log_user_activity

router = APIRouter()

@router.get("", response_model=List[OrderOut])
def get_orders(
    search: Optional[str] = Query(None),
    order_status: Optional[OrderStatus] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    q = db.query(Order).options(joinedload(Order.items))
    if current_user.role == UserRole.customer:
        q = q.filter(Order.customer_email == current_user.email)
    if search:
        q = q.filter(
            Order.id.ilike(f"%{search}%") |
            Order.customer_name.ilike(f"%{search}%") |
            Order.customer_email.ilike(f"%{search}%")
        )
    if order_status:
        q = q.filter(Order.status == order_status)
    return q.order_by(Order.created_at.desc()).all()

@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    order = db.query(Order).options(joinedload(Order.items)).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if current_user.role == UserRole.customer and order.customer_email != current_user.email:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    return order

@router.patch("/{order_id}/status", response_model=OrderOut)
def update_order_status(
    order_id: str,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.sales_manager, UserRole.support))
):
    order = db.query(Order).options(joinedload(Order.items)).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    order.status     = payload.status
    order.updated_at = date.today()
    log_user_activity(
        db,
        user=current_user,
        session_id=getattr(current_user, "_session_id", None) or "unknown",
        action="update_order_status",
        entity_type="order",
        entity_id=order.id,
        details={"status": payload.status.value},
    )
    db.commit()
    db.refresh(order)
    return order
