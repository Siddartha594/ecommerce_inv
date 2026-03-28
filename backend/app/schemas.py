from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import date, datetime
from .models import UserRole, OrderStatus, ProductCategory, IssueStatus


# ── AUTH ──────────────────────────────────────────────────────────────────────
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"

class TokenRefreshResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ── USER ──────────────────────────────────────────────────────────────────────
class UserOut(BaseModel):
    id: str
    name: str
    email: str
    role: UserRole
    avatar: Optional[str]
    created_at: Optional[date]

    class Config:
        from_attributes = True


# ── PRODUCT ───────────────────────────────────────────────────────────────────
class ProductCreate(BaseModel):
    name: str = Field(..., min_length=1)
    sku: str  = Field(..., min_length=1)
    category: ProductCategory
    price: float = Field(..., gt=0)
    cost_price: float = Field(..., gt=0)
    description: Optional[str] = ""
    image_url: Optional[str] = ""
    is_active: bool = True

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    sku: Optional[str] = None
    category: Optional[ProductCategory] = None
    price: Optional[float] = Field(None, gt=0)
    cost_price: Optional[float] = Field(None, gt=0)
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_active: Optional[bool] = None

class ProductOut(BaseModel):
    id: str
    name: str
    sku: str
    category: ProductCategory
    price: float
    cost_price: float
    description: Optional[str]
    image_url: Optional[str]
    is_active: bool
    created_at: Optional[date]

    class Config:
        from_attributes = True


# ── INVENTORY ─────────────────────────────────────────────────────────────────
class InventoryUpdate(BaseModel):
    quantity: int = Field(..., ge=0)

class InventoryOut(BaseModel):
    id: str
    product_id: Optional[str]
    quantity: int
    reorder_level: int
    warehouse_location: Optional[str]
    last_updated: Optional[date]
    product: Optional[ProductOut]

    class Config:
        from_attributes = True


# ── CUSTOMER ──────────────────────────────────────────────────────────────────
class CustomerCreate(BaseModel):
    name: str = Field(..., min_length=1)
    email: EmailStr
    phone: Optional[str] = ""
    address: Optional[str] = ""
    is_active: bool = True

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    is_active: Optional[bool] = None

class CustomerOut(BaseModel):
    id: str
    name: str
    email: str
    phone: Optional[str]
    address: Optional[str]
    total_orders: int
    total_spent: float
    joined_at: Optional[date]
    is_active: bool

    class Config:
        from_attributes = True


# ── ORDER ─────────────────────────────────────────────────────────────────────
class OrderItemOut(BaseModel):
    product_id: Optional[str]
    product_name: str
    quantity: int
    unit_price: float

    class Config:
        from_attributes = True

class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class CheckoutRequest(BaseModel):
    shipping_address: str = Field(..., min_length=5)

class OrderOut(BaseModel):
    id: str
    customer_id: str
    customer_name: str
    customer_email: str
    total_amount: float
    status: OrderStatus
    shipping_address: Optional[str]
    created_at: Optional[date]
    updated_at: Optional[date]
    items: List[OrderItemOut] = []

    class Config:
        from_attributes = True


class CartItemCreate(BaseModel):
    product_id: str
    quantity: int = Field(1, ge=1)


class CartItemUpdate(BaseModel):
    quantity: int = Field(..., ge=0)


class CartItemOut(BaseModel):
    id: int
    product_id: str
    quantity: int
    added_at: Optional[date]
    updated_at: Optional[date]
    product: ProductOut
    line_total: float


class CartSummaryOut(BaseModel):
    items: List[CartItemOut]
    total_items: int
    total_amount: float


class UserSessionOut(BaseModel):
    id: int
    session_id: str
    user_id: str
    user_name: str
    user_email: str
    user_role: UserRole
    action: str
    entity_type: Optional[str]
    entity_id: Optional[str]
    details: Optional[str]
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ── REPORTS ───────────────────────────────────────────────────────────────────
class ReportSummary(BaseModel):
    total_revenue: float
    total_orders: int
    total_products: int
    total_customers: int
    orders_by_status: List[dict]
    low_stock_count: int
    out_of_stock_count: int
    category_revenue: List[dict]
    monthly_sales: List[dict]
    top_products: List[dict]
    revenue_growth: Optional[float] = None
    orders_growth: Optional[float] = None


# ── SUPPORT ISSUES ────────────────────────────────────────────────────────────
class SupportIssueCreate(BaseModel):
    title: str = Field(..., min_length=1)
    description: str = Field(..., min_length=1)
    product_id: Optional[str] = None
    order_id: Optional[str] = None
    image_url: Optional[str] = None


class SupportIssueUpdate(BaseModel):
    status: IssueStatus


class SupportIssueOut(BaseModel):
    id: str
    title: str
    description: str
    product_id: Optional[str]
    product_name: Optional[str]
    order_id: Optional[str]
    image_url: Optional[str]
    reported_by: str
    reported_name: str
    status: IssueStatus
    created_at: Optional[date]
    updated_at: Optional[date]

    class Config:
        from_attributes = True


TokenResponse.model_rebuild()
