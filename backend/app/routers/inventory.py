from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import date
from ..database import get_db
from ..models import Inventory, UserRole, User
from ..schemas import InventoryOut, InventoryUpdate
from ..auth import get_current_user, require_roles
from ..services import log_user_activity

router = APIRouter()

@router.get("", response_model=List[InventoryOut])
def get_inventory(
    search: Optional[str] = Query(None),
    stock_status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    q = db.query(Inventory).options(joinedload(Inventory.product))
    items = q.all()
    if search:
        items = [i for i in items if i.product and (
            search.lower() in i.product.name.lower() or
            search.lower() in i.product.sku.lower()
        )]
    if stock_status == "out":
        items = [i for i in items if i.quantity == 0]
    elif stock_status == "low":
        items = [i for i in items if 0 < i.quantity <= i.reorder_level]
    elif stock_status == "ok":
        items = [i for i in items if i.quantity > i.reorder_level]
    return items

@router.get("/{inventory_id}", response_model=InventoryOut)
def get_inventory_item(inventory_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    item = db.query(Inventory).options(joinedload(Inventory.product)).filter(Inventory.id == inventory_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found")
    return item

@router.put("/{inventory_id}", response_model=InventoryOut)
def update_inventory(
    inventory_id: str,
    payload: InventoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.inventory_manager))
):
    item = db.query(Inventory).options(joinedload(Inventory.product)).filter(Inventory.id == inventory_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found")
    item.quantity     = payload.quantity
    item.last_updated = date.today()
    log_user_activity(
        db,
        user=current_user,
        session_id=getattr(current_user, "_session_id", None) or "unknown",
        action="update_inventory",
        entity_type="inventory",
        entity_id=item.id,
        details={"product_id": item.product_id, "quantity": payload.quantity},
    )
    db.commit()
    db.refresh(item)
    return item
