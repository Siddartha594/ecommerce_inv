from datetime import date
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import CartItem, Inventory, Order, OrderItem, OrderStatus, Product, User, UserRole
from ..schemas import CartItemCreate, CartItemOut, CartItemUpdate, CartSummaryOut, CheckoutRequest, OrderOut
from ..services import cart_total, ensure_customer_for_user, ensure_product_available, log_user_activity, next_order_id

router = APIRouter()


def get_cart_items(db: Session, user: User) -> List[CartItem]:
    return (
        db.query(CartItem)
        .options(joinedload(CartItem.product))
        .filter(CartItem.user_id == user.id)
        .order_by(CartItem.updated_at.desc(), CartItem.id.desc())
        .all()
    )


def cart_response(items: List[CartItem]) -> CartSummaryOut:
    cart_items = [
        CartItemOut(
            id=item.id,
            product_id=item.product_id,
            quantity=item.quantity,
            added_at=item.added_at,
            updated_at=item.updated_at,
            product=item.product,
            line_total=float(item.product.price) * item.quantity,
        )
        for item in items
        if item.product
    ]
    return CartSummaryOut(
        items=cart_items,
        total_items=sum(item.quantity for item in items),
        total_amount=cart_total(items),
    )


@router.get("", response_model=CartSummaryOut)
def list_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.customer)),
):
    return cart_response(get_cart_items(db, current_user))


@router.post("", response_model=CartSummaryOut, status_code=status.HTTP_201_CREATED)
def add_to_cart(
    payload: CartItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.customer)),
):
    customer = ensure_customer_for_user(db, current_user)
    product = db.query(Product).options(joinedload(Product.inventory)).filter(Product.id == payload.product_id, Product.is_active == True).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    try:
        ensure_product_available(product, payload.quantity)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    item = db.query(CartItem).filter(CartItem.user_id == current_user.id, CartItem.product_id == product.id).first()
    if item:
        new_quantity = item.quantity + payload.quantity
        try:
            ensure_product_available(product, new_quantity)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        item.quantity = new_quantity
        item.updated_at = date.today()
    else:
        item = CartItem(
            user_id=current_user.id,
            customer_id=customer.id,
            product_id=product.id,
            quantity=payload.quantity,
            added_at=date.today(),
            updated_at=date.today(),
        )
        db.add(item)

    log_user_activity(
        db,
        user=current_user,
        session_id=getattr(current_user, "_session_id", None) or "unknown",
        action="add_to_cart",
        entity_type="product",
        entity_id=product.id,
        details={"quantity": payload.quantity, "cart_quantity": item.quantity if item.id else payload.quantity},
    )
    db.commit()
    return cart_response(get_cart_items(db, current_user))


@router.patch("/{cart_item_id}", response_model=CartSummaryOut)
def update_cart_item(
    cart_item_id: int,
    payload: CartItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.customer)),
):
    item = (
        db.query(CartItem)
        .options(joinedload(CartItem.product).joinedload(Product.inventory))
        .filter(CartItem.id == cart_item_id, CartItem.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found")

    if payload.quantity == 0:
        db.delete(item)
        log_user_activity(
            db,
            user=current_user,
            session_id=getattr(current_user, "_session_id", None) or "unknown",
            action="remove_from_cart",
            entity_type="product",
            entity_id=item.product_id,
        )
        db.commit()
        return cart_response(get_cart_items(db, current_user))

    try:
        ensure_product_available(item.product, payload.quantity)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    item.quantity = payload.quantity
    item.updated_at = date.today()
    log_user_activity(
        db,
        user=current_user,
        session_id=getattr(current_user, "_session_id", None) or "unknown",
        action="update_cart",
        entity_type="product",
        entity_id=item.product_id,
        details={"quantity": payload.quantity},
    )
    db.commit()
    return cart_response(get_cart_items(db, current_user))


@router.delete("/{cart_item_id}", response_model=CartSummaryOut)
def remove_cart_item(
    cart_item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.customer)),
):
    item = db.query(CartItem).filter(CartItem.id == cart_item_id, CartItem.user_id == current_user.id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found")
    product_id = item.product_id
    db.delete(item)
    log_user_activity(
        db,
        user=current_user,
        session_id=getattr(current_user, "_session_id", None) or "unknown",
        action="remove_from_cart",
        entity_type="product",
        entity_id=product_id,
    )
    db.commit()
    return cart_response(get_cart_items(db, current_user))


@router.post("/checkout", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def checkout_cart(
    payload: CheckoutRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.customer)),
):
    cart_items = (
        db.query(CartItem)
        .options(joinedload(CartItem.product).joinedload(Product.inventory))
        .filter(CartItem.user_id == current_user.id)
        .all()
    )
    if not cart_items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Your cart is empty")

    customer = ensure_customer_for_user(db, current_user)
    if payload.shipping_address.strip():
        customer.address = payload.shipping_address.strip()

    try:
        for item in cart_items:
            ensure_product_available(item.product, item.quantity)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    total_amount = cart_total(cart_items)
    order = Order(
        id=next_order_id(db),
        customer_id=customer.id,
        customer_name=customer.name,
        customer_email=customer.email,
        total_amount=total_amount,
        status=OrderStatus.pending,
        shipping_address=payload.shipping_address.strip(),
        created_at=date.today(),
        updated_at=date.today(),
    )
    db.add(order)
    db.flush()

    for item in cart_items:
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=item.product_id,
                product_name=item.product.name,
                quantity=item.quantity,
                unit_price=float(item.product.price),
            )
        )
        inventory = db.query(Inventory).filter(Inventory.product_id == item.product_id).first()
        if inventory:
            inventory.quantity -= item.quantity
            inventory.last_updated = date.today()
        db.delete(item)

    customer.total_orders += 1
    customer.total_spent = float(customer.total_spent) + total_amount
    log_user_activity(
        db,
        user=current_user,
        session_id=getattr(current_user, "_session_id", None) or "unknown",
        action="checkout",
        entity_type="order",
        entity_id=order.id,
        details={"total_amount": total_amount, "items": len(cart_items)},
    )
    db.commit()
    db.refresh(order)
    return db.query(Order).options(joinedload(Order.items)).filter(Order.id == order.id).first()
