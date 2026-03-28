from datetime import date
from passlib.context import CryptContext
from .database import SessionLocal
from .models import User, Product, Inventory, Customer, Order, OrderItem, UserRole, OrderStatus, ProductCategory

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def seed():
    db = SessionLocal()
    try:
        # Skip if already seeded
        if db.query(User).first():
            print("Database already seeded, skipping.")
            return

        # ── USERS ──────────────────────────────────────────────────────────
        users = [
            User(id="U001", name="Alex Carter",  email="admin@shopflow.com",     password=pwd_context.hash("admin123"),   role=UserRole.admin,             avatar="AC", created_at=date(2023, 1, 10)),
            User(id="U002", name="Maria Lopez",  email="inventory@shopflow.com", password=pwd_context.hash("inv123"),     role=UserRole.inventory_manager, avatar="ML", created_at=date(2023, 2, 15)),
            User(id="U003", name="James Wilson", email="sales@shopflow.com",     password=pwd_context.hash("sales123"),   role=UserRole.sales_manager,     avatar="JW", created_at=date(2023, 3, 20)),
            User(id="U004", name="Sara Ahmed",   email="support@shopflow.com",   password=pwd_context.hash("support123"), role=UserRole.support,           avatar="SA", created_at=date(2023, 4,  5)),
            User(id="U005", name="Tom Harris",   email="customer@shopflow.com",  password=pwd_context.hash("cust123"),    role=UserRole.customer,          avatar="TH", created_at=date(2023, 5, 12)),
        ]
        db.add_all(users)
        db.commit()

        # ── PRODUCTS ───────────────────────────────────────────────────────
        products = [
            Product(id="P001", name="iPhone 15 Pro",          sku="APPL-IP15P",  category=ProductCategory.electronics, price=1199.99, cost_price=850.00, description="Latest Apple flagship smartphone with titanium design.", image_url="", is_active=True,  created_at=date(2024, 1,  5)),
            Product(id="P002", name="Samsung 4K Smart TV",    sku="SAMS-TV55",   category=ProductCategory.electronics, price=799.99,  cost_price=520.00, description="55-inch 4K QLED Smart TV with HDR support.",            image_url="", is_active=True,  created_at=date(2024, 1,  8)),
            Product(id="P003", name="Nike Air Max 270",        sku="NIKE-AM270",  category=ProductCategory.clothing,    price=149.99,  cost_price=65.00,  description="Comfortable running shoes with Air Max cushioning.",     image_url="", is_active=True,  created_at=date(2024, 1, 12)),
            Product(id="P004", name="Levi's 501 Jeans",        sku="LEVI-501-32", category=ProductCategory.clothing,    price=89.99,   cost_price=35.00,  description="Classic straight-fit jeans in dark wash.",              image_url="", is_active=True,  created_at=date(2024, 1, 15)),
            Product(id="P005", name="The Pragmatic Programmer",sku="BOOK-TPP",    category=ProductCategory.books,       price=49.99,   cost_price=18.00,  description="Essential guide for software developers.",              image_url="", is_active=True,  created_at=date(2024, 1, 18)),
            Product(id="P006", name="Dyson V15 Vacuum",        sku="DSON-V15",    category=ProductCategory.home_garden, price=699.99,  cost_price=420.00, description="Cordless vacuum with laser dust detection.",            image_url="", is_active=True,  created_at=date(2024, 1, 20)),
            Product(id="P007", name="Yoga Mat Pro",            sku="SPRT-YMP",    category=ProductCategory.sports,      price=59.99,   cost_price=22.00,  description="Non-slip premium yoga mat, 6mm thick.",                 image_url="", is_active=True,  created_at=date(2024, 1, 22)),
            Product(id="P008", name="LEGO Technic Set",        sku="LEGO-TCH42",  category=ProductCategory.toys,        price=129.99,  cost_price=58.00,  description="Advanced LEGO Technic building set for ages 10+.",      image_url="", is_active=True,  created_at=date(2024, 1, 25)),
            Product(id="P009", name="MacBook Air M2",          sku="APPL-MBA-M2", category=ProductCategory.electronics, price=1299.99, cost_price=920.00, description="Ultra-thin laptop with Apple M2 chip.",                 image_url="", is_active=True,  created_at=date(2024, 2,  1)),
            Product(id="P010", name="Sony WH-1000XM5",         sku="SONY-WH5",    category=ProductCategory.electronics, price=349.99,  cost_price=195.00, description="Industry-leading noise cancelling headphones.",         image_url="", is_active=False, created_at=date(2024, 2,  5)),
            Product(id="P011", name="Instant Pot Duo 7-in-1",  sku="INST-DUO7",   category=ProductCategory.home_garden, price=99.99,   cost_price=45.00,  description="Multi-use pressure cooker, 6 quart.",                   image_url="", is_active=True,  created_at=date(2024, 2,  8)),
            Product(id="P012", name="Adidas Ultraboost 23",    sku="ADID-UB23",   category=ProductCategory.sports,      price=189.99,  cost_price=88.00,  description="High-performance running shoes with Boost midsole.",    image_url="", is_active=True,  created_at=date(2024, 2, 10)),
        ]
        db.add_all(products)
        db.commit()

        # ── INVENTORY ──────────────────────────────────────────────────────
        inventory = [
            Inventory(id="INV001", product_id="P001", quantity=45,  reorder_level=10, warehouse_location="A-01-03", last_updated=date(2024, 6, 20)),
            Inventory(id="INV002", product_id="P002", quantity=28,  reorder_level=8,  warehouse_location="A-02-01", last_updated=date(2024, 6, 21)),
            Inventory(id="INV003", product_id="P003", quantity=7,   reorder_level=15, warehouse_location="B-01-02", last_updated=date(2024, 6, 22)),
            Inventory(id="INV004", product_id="P004", quantity=3,   reorder_level=10, warehouse_location="B-01-05", last_updated=date(2024, 6, 22)),
            Inventory(id="INV005", product_id="P005", quantity=120, reorder_level=20, warehouse_location="C-03-01", last_updated=date(2024, 6, 18)),
            Inventory(id="INV006", product_id="P006", quantity=15,  reorder_level=5,  warehouse_location="A-03-02", last_updated=date(2024, 6, 19)),
            Inventory(id="INV007", product_id="P007", quantity=0,   reorder_level=10, warehouse_location="B-02-03", last_updated=date(2024, 6, 23)),
            Inventory(id="INV008", product_id="P008", quantity=55,  reorder_level=12, warehouse_location="C-01-04", last_updated=date(2024, 6, 17)),
            Inventory(id="INV009", product_id="P009", quantity=22,  reorder_level=8,  warehouse_location="A-01-06", last_updated=date(2024, 6, 20)),
            Inventory(id="INV010", product_id="P010", quantity=18,  reorder_level=6,  warehouse_location="A-02-04", last_updated=date(2024, 6, 21)),
            Inventory(id="INV011", product_id="P011", quantity=4,   reorder_level=10, warehouse_location="A-03-05", last_updated=date(2024, 6, 22)),
            Inventory(id="INV012", product_id="P012", quantity=33,  reorder_level=10, warehouse_location="B-01-07", last_updated=date(2024, 6, 20)),
        ]
        db.add_all(inventory)
        db.commit()

        # ── CUSTOMERS ──────────────────────────────────────────────────────
        customers = [
            Customer(id="C001", name="Emily Johnson",  email="emily@email.com",   phone="+1-555-0201", address="123 Oak St, New York, NY 10001",          total_orders=12, total_spent=3450.80, joined_at=date(2023, 3, 15), is_active=True),
            Customer(id="C002", name="Michael Brown",  email="michael@email.com", phone="+1-555-0202", address="456 Pine Ave, Los Angeles, CA 90001",     total_orders=8,  total_spent=2100.50, joined_at=date(2023, 4, 20), is_active=True),
            Customer(id="C003", name="Jessica Davis",  email="jessica@email.com", phone="+1-555-0203", address="789 Elm Rd, Chicago, IL 60601",           total_orders=5,  total_spent=890.25,  joined_at=date(2023, 6, 10), is_active=True),
            Customer(id="C004", name="David Martinez", email="david@email.com",   phone="+1-555-0204", address="321 Maple Dr, Houston, TX 77001",         total_orders=20, total_spent=7820.00, joined_at=date(2023, 1,  5), is_active=True),
            Customer(id="C005", name="Sarah Wilson",   email="sarah@email.com",   phone="+1-555-0205", address="654 Cedar Ln, Phoenix, AZ 85001",         total_orders=3,  total_spent=450.75,  joined_at=date(2023, 8, 22), is_active=False),
            Customer(id="C006", name="Chris Taylor",   email="chris@email.com",   phone="+1-555-0206", address="987 Birch Blvd, Philadelphia, PA 19101",  total_orders=15, total_spent=5230.40, joined_at=date(2023, 2, 18), is_active=True),
            Customer(id="C007", name="Amanda Lee",     email="amanda@email.com",  phone="+1-555-0207", address="147 Walnut St, San Antonio, TX 78201",    total_orders=7,  total_spent=1680.90, joined_at=date(2023, 5, 30), is_active=True),
            Customer(id="C008", name="Robert Garcia",  email="robert@email.com",  phone="+1-555-0208", address="258 Spruce Ave, San Diego, CA 92101",     total_orders=11, total_spent=4120.60, joined_at=date(2023, 3,  8), is_active=True),
        ]
        db.add_all(customers)
        db.commit()

        # ── ORDERS ─────────────────────────────────────────────────────────
        orders = [
            Order(id="ORD-001", customer_id="C001", customer_name="Emily Johnson",  customer_email="emily@email.com",   total_amount=1549.98, status=OrderStatus.delivered,  shipping_address="123 Oak St, New York, NY 10001",         created_at=date(2024, 6,  1), updated_at=date(2024, 6,  5)),
            Order(id="ORD-002", customer_id="C002", customer_name="Michael Brown",  customer_email="michael@email.com", total_amount=799.99,  status=OrderStatus.shipped,    shipping_address="456 Pine Ave, Los Angeles, CA 90001",    created_at=date(2024, 6,  5), updated_at=date(2024, 6,  7)),
            Order(id="ORD-003", customer_id="C003", customer_name="Jessica Davis",  customer_email="jessica@email.com", total_amount=389.97,  status=OrderStatus.processing, shipping_address="789 Elm Rd, Chicago, IL 60601",          created_at=date(2024, 6,  8), updated_at=date(2024, 6,  8)),
            Order(id="ORD-004", customer_id="C004", customer_name="David Martinez", customer_email="david@email.com",   total_amount=1299.99, status=OrderStatus.delivered,  shipping_address="321 Maple Dr, Houston, TX 77001",        created_at=date(2024, 6,  2), updated_at=date(2024, 6,  6)),
            Order(id="ORD-005", customer_id="C005", customer_name="Sarah Wilson",   customer_email="sarah@email.com",   total_amount=59.99,   status=OrderStatus.cancelled,  shipping_address="654 Cedar Ln, Phoenix, AZ 85001",        created_at=date(2024, 6,  3), updated_at=date(2024, 6,  4)),
            Order(id="ORD-006", customer_id="C006", customer_name="Chris Taylor",   customer_email="chris@email.com",   total_amount=799.98,  status=OrderStatus.delivered,  shipping_address="987 Birch Blvd, Philadelphia, PA 19101", created_at=date(2024, 5, 28), updated_at=date(2024, 6,  2)),
            Order(id="ORD-007", customer_id="C007", customer_name="Amanda Lee",     customer_email="amanda@email.com",  total_amount=259.98,  status=OrderStatus.pending,    shipping_address="147 Walnut St, San Antonio, TX 78201",   created_at=date(2024, 6, 10), updated_at=date(2024, 6, 10)),
            Order(id="ORD-008", customer_id="C008", customer_name="Robert Garcia",  customer_email="robert@email.com",  total_amount=239.98,  status=OrderStatus.shipped,    shipping_address="258 Spruce Ave, San Diego, CA 92101",    created_at=date(2024, 6,  9), updated_at=date(2024, 6, 10)),
            Order(id="ORD-009", customer_id="C001", customer_name="Emily Johnson",  customer_email="emily@email.com",   total_amount=1299.99, status=OrderStatus.processing, shipping_address="123 Oak St, New York, NY 10001",         created_at=date(2024, 6, 11), updated_at=date(2024, 6, 11)),
            Order(id="ORD-010", customer_id="C004", customer_name="David Martinez", customer_email="david@email.com",   total_amount=2399.98, status=OrderStatus.pending,    shipping_address="321 Maple Dr, Houston, TX 77001",        created_at=date(2024, 6, 12), updated_at=date(2024, 6, 12)),
        ]
        db.add_all(orders)
        db.commit()

        # ── ORDER ITEMS ────────────────────────────────────────────────────
        order_items = [
            OrderItem(order_id="ORD-001", product_id="P001", product_name="iPhone 15 Pro",          quantity=1, unit_price=1199.99),
            OrderItem(order_id="ORD-001", product_id="P010", product_name="Sony WH-1000XM5",         quantity=1, unit_price=349.99),
            OrderItem(order_id="ORD-002", product_id="P002", product_name="Samsung 4K Smart TV",    quantity=1, unit_price=799.99),
            OrderItem(order_id="ORD-003", product_id="P003", product_name="Nike Air Max 270",        quantity=2, unit_price=149.99),
            OrderItem(order_id="ORD-003", product_id="P004", product_name="Levi's 501 Jeans",        quantity=1, unit_price=89.99),
            OrderItem(order_id="ORD-004", product_id="P009", product_name="MacBook Air M2",          quantity=1, unit_price=1299.99),
            OrderItem(order_id="ORD-005", product_id="P007", product_name="Yoga Mat Pro",            quantity=1, unit_price=59.99),
            OrderItem(order_id="ORD-006", product_id="P006", product_name="Dyson V15 Vacuum",        quantity=1, unit_price=699.99),
            OrderItem(order_id="ORD-006", product_id="P011", product_name="Instant Pot Duo 7-in-1",  quantity=1, unit_price=99.99),
            OrderItem(order_id="ORD-007", product_id="P008", product_name="LEGO Technic Set",        quantity=2, unit_price=129.99),
            OrderItem(order_id="ORD-008", product_id="P012", product_name="Adidas Ultraboost 23",    quantity=1, unit_price=189.99),
            OrderItem(order_id="ORD-008", product_id="P005", product_name="The Pragmatic Programmer",quantity=1, unit_price=49.99),
            OrderItem(order_id="ORD-009", product_id="P009", product_name="MacBook Air M2",          quantity=1, unit_price=1299.99),
            OrderItem(order_id="ORD-010", product_id="P001", product_name="iPhone 15 Pro",          quantity=2, unit_price=1199.99),
        ]
        db.add_all(order_items)
        db.commit()

        print("✅ Database seeded successfully!")

    except Exception as e:
        db.rollback()
        print(f"❌ Seeding failed: {e}")
        raise
    finally:
        db.close()
