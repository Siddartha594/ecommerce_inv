import enum
from sqlalchemy import Column, String, Boolean, Numeric, Integer, Date, DateTime, Text, Enum, ForeignKey
from sqlalchemy.orm import relationship
from .database import Base


class UserRole(str, enum.Enum):
    admin             = "admin"
    inventory_manager = "inventory_manager"
    sales_manager     = "sales_manager"
    support           = "support"
    customer          = "customer"


class OrderStatus(str, enum.Enum):
    pending    = "pending"
    processing = "processing"
    shipped    = "shipped"
    delivered  = "delivered"
    cancelled  = "cancelled"
    refunded   = "refunded"


class IssueStatus(str, enum.Enum):
    open = "open"
    in_progress = "in_progress"
    resolved = "resolved"


class ProductCategory(str, enum.Enum):
    electronics  = "Electronics"
    clothing     = "Clothing"
    books        = "Books"
    home_garden  = "Home & Garden"
    sports       = "Sports"
    toys         = "Toys"
    beauty       = "Beauty"
    automotive   = "Automotive"


class User(Base):
    __tablename__ = "users"

    id         = Column(String(10),  primary_key=True)
    name       = Column(String(100), nullable=False)
    email      = Column(String(150), nullable=False, unique=True)
    password   = Column(String(255), nullable=False)
    role       = Column(Enum(UserRole), nullable=False)
    avatar     = Column(String(10))
    created_at = Column(Date)

    cart_items = relationship("CartItem", back_populates="user", cascade="all, delete-orphan")
    sessions   = relationship("UserSession", back_populates="user", cascade="all, delete-orphan")


class Product(Base):
    __tablename__ = "products"

    id          = Column(String(10),  primary_key=True)
    name        = Column(String(150), nullable=False)
    sku         = Column(String(50),  nullable=False, unique=True)
    category    = Column(Enum(ProductCategory), nullable=False)
    price       = Column(Numeric(10, 2), nullable=False)
    cost_price  = Column(Numeric(10, 2), nullable=False)
    description = Column(Text)
    image_url   = Column(String(255))
    is_active   = Column(Boolean, default=True)
    created_at  = Column(Date)

    inventory   = relationship("Inventory", back_populates="product", uselist=False)
    order_items = relationship("OrderItem", back_populates="product")
    cart_items  = relationship("CartItem", back_populates="product")


class Inventory(Base):
    __tablename__ = "inventory"

    id                 = Column(String(10), primary_key=True)
    product_id         = Column(String(10), ForeignKey("products.id", ondelete="CASCADE"), unique=True)
    quantity           = Column(Integer, default=0)
    reorder_level      = Column(Integer, default=10)
    warehouse_location = Column(String(50))
    last_updated       = Column(Date)

    product = relationship("Product", back_populates="inventory")


class Customer(Base):
    __tablename__ = "customers"

    id           = Column(String(10),  primary_key=True)
    name         = Column(String(100), nullable=False)
    email        = Column(String(150), nullable=False, unique=True)
    phone        = Column(String(20))
    address      = Column(Text)
    total_orders = Column(Integer,      default=0)
    total_spent  = Column(Numeric(10, 2), default=0.00)
    joined_at    = Column(Date)
    is_active    = Column(Boolean, default=True)

    orders = relationship("Order", back_populates="customer")
    cart_items = relationship("CartItem", back_populates="customer")


class Order(Base):
    __tablename__ = "orders"

    id               = Column(String(10),  primary_key=True)
    customer_id      = Column(String(10),  ForeignKey("customers.id", ondelete="RESTRICT"))
    customer_name    = Column(String(100), nullable=False)
    customer_email   = Column(String(150), nullable=False)
    total_amount     = Column(Numeric(10, 2), nullable=False)
    status           = Column(Enum(OrderStatus), default=OrderStatus.pending)
    shipping_address = Column(Text)
    created_at       = Column(Date)
    updated_at       = Column(Date)

    customer = relationship("Customer", back_populates="orders")
    items    = relationship("OrderItem", back_populates="order")


class OrderItem(Base):
    __tablename__ = "order_items"

    id           = Column(Integer,      primary_key=True, autoincrement=True)
    order_id     = Column(String(10),   ForeignKey("orders.id",   ondelete="CASCADE"))
    product_id   = Column(String(10),   ForeignKey("products.id", ondelete="RESTRICT"))
    product_name = Column(String(150),  nullable=False)
    quantity     = Column(Integer,      nullable=False)
    unit_price   = Column(Numeric(10, 2), nullable=False)

    order   = relationship("Order",   back_populates="items")
    product = relationship("Product", back_populates="order_items")


class SupportIssue(Base):
    __tablename__ = "support_issues"

    id             = Column(String(10), primary_key=True)
    title          = Column(String(150), nullable=False)
    description    = Column(Text, nullable=False)
    product_id     = Column(String(10), ForeignKey("products.id", ondelete="SET NULL"), nullable=True)
    product_name   = Column(String(150))
    order_id       = Column(String(10), ForeignKey("orders.id", ondelete="SET NULL"), nullable=True)
    image_url      = Column(Text)
    reported_by    = Column(String(150), nullable=False)
    reported_name  = Column(String(100), nullable=False)
    status         = Column(Enum(IssueStatus), default=IssueStatus.open, nullable=False)
    created_at     = Column(Date)
    updated_at     = Column(Date)

    product = relationship("Product")
    order   = relationship("Order")


class CartItem(Base):
    __tablename__ = "cart_items"

    id          = Column(Integer, primary_key=True, autoincrement=True)
    user_id     = Column(String(10), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    customer_id = Column(String(10), ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    product_id  = Column(String(10), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    quantity    = Column(Integer, nullable=False, default=1)
    added_at    = Column(Date, nullable=False)
    updated_at  = Column(Date, nullable=False)

    user     = relationship("User", back_populates="cart_items")
    customer = relationship("Customer", back_populates="cart_items")
    product  = relationship("Product", back_populates="cart_items")


class UserSession(Base):
    __tablename__ = "user_sessions"

    id           = Column(Integer, primary_key=True, autoincrement=True)
    session_id   = Column(String(64), nullable=False, index=True)
    user_id      = Column(String(10), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    user_name    = Column(String(100), nullable=False)
    user_email   = Column(String(150), nullable=False)
    user_role    = Column(Enum(UserRole), nullable=False)
    action       = Column(String(50), nullable=False)
    entity_type  = Column(String(50))
    entity_id    = Column(String(50))
    details      = Column(Text)
    is_active    = Column(Boolean, nullable=False, default=True)
    created_at   = Column(DateTime, nullable=False)

    user = relationship("User", back_populates="sessions")
