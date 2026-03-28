from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date
from ..database import get_db
from ..models import Product, Inventory, ProductCategory, UserRole
from ..schemas import ProductCreate, ProductUpdate, ProductOut
from ..auth import get_current_user, require_roles
from ..models import User

router = APIRouter()

def next_prefixed_id(existing_ids: list[tuple[str]], prefix: str) -> str:
    max_num = 0

    for (record_id,) in existing_ids:
        if not record_id or not record_id.startswith(prefix):
            continue
        suffix = record_id[len(prefix):]
        if suffix.isdigit():
            max_num = max(max_num, int(suffix))

    return prefix + str(max_num + 1).zfill(3)

def next_product_id(db: Session) -> str:
    return next_prefixed_id(db.query(Product.id).all(), "P")

def next_inventory_id(db: Session) -> str:
    return next_prefixed_id(db.query(Inventory.id).all(), "INV")

@router.get("", response_model=List[ProductOut])
def get_products(
    search: Optional[str] = Query(None),
    category: Optional[ProductCategory] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    q = db.query(Product)
    if search:
        q = q.filter(Product.name.ilike(f"%{search}%") | Product.sku.ilike(f"%{search}%"))
    if category:
        q = q.filter(Product.category == category)
    if is_active is not None:
        q = q.filter(Product.is_active == is_active)
    return q.all()

@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return product

@router.post("", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.inventory_manager))
):
    if db.query(Product).filter(Product.sku == payload.sku).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="SKU already exists")
    product = Product(**payload.model_dump(), id=next_product_id(db), created_at=date.today())
    db.add(product)
    inv = Inventory(
        id=next_inventory_id(db),
        product_id=product.id,
        quantity=0,
        reorder_level=10,
        warehouse_location="TBD",
        last_updated=date.today()
    )
    db.add(inv)
    db.commit()
    db.refresh(product)
    return product

@router.put("/{product_id}", response_model=ProductOut)
def update_product(
    product_id: str,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.inventory_manager))
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    for key, val in payload.model_dump(exclude_unset=True).items():
        setattr(product, key, val)
    db.commit()
    db.refresh(product)
    return product

@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.admin))
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    db.delete(product)
    db.commit()
