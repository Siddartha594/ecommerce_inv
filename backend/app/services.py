from __future__ import annotations

import json
from datetime import date, datetime
from typing import Any, Optional

from sqlalchemy.orm import Session

from .models import CartItem, Customer, Order, Product, User, UserSession


def next_prefixed_id(ids: list[tuple[str]], prefix: str, separator: str = "") -> str:
    max_num = 0
    for (record_id,) in ids:
        if not record_id or not record_id.startswith(prefix):
            continue
        suffix = record_id[len(prefix):]
        if separator and suffix.startswith(separator):
            suffix = suffix[len(separator):]
        if suffix.isdigit():
            max_num = max(max_num, int(suffix))
    return f"{prefix}{separator}{str(max_num + 1).zfill(3)}"


def next_order_id(db: Session) -> str:
    return next_prefixed_id(db.query(Order.id).all(), "ORD", "-")


def next_customer_id(db: Session) -> str:
    return next_prefixed_id(db.query(Customer.id).all(), "C")


def ensure_customer_for_user(db: Session, user: User) -> Customer:
    customer = db.query(Customer).filter(Customer.email == user.email).first()
    if customer:
        if customer.name != user.name:
            customer.name = user.name
        return customer

    customer = Customer(
        id=next_customer_id(db),
        name=user.name,
        email=user.email,
        phone="",
        address="",
        total_orders=0,
        total_spent=0,
        joined_at=user.created_at or date.today(),
        is_active=True,
    )
    db.add(customer)
    db.flush()
    return customer


def serialize_details(details: Optional[dict[str, Any]]) -> Optional[str]:
    if not details:
        return None
    return json.dumps(details, default=str)


def log_user_activity(
    db: Session,
    *,
    user: User,
    session_id: str,
    action: str,
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    details: Optional[dict[str, Any]] = None,
    is_active: bool = True,
) -> UserSession:
    activity = UserSession(
        session_id=session_id or "unknown",
        user_id=user.id,
        user_name=user.name,
        user_email=user.email,
        user_role=user.role,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=serialize_details(details),
        is_active=is_active,
        created_at=datetime.utcnow(),
    )
    db.add(activity)
    return activity


def cart_total(items: list[CartItem]) -> float:
    return float(sum(float(item.product.price) * item.quantity for item in items if item.product))


def ensure_product_available(product: Product, quantity: int) -> None:
    inventory = product.inventory
    if not inventory or inventory.quantity < quantity:
        raise ValueError(f"Insufficient inventory for {product.name}")
