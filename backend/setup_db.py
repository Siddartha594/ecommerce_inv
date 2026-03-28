import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import engine, Base
from app.models import (
    User, Product, Inventory, Customer, Order, OrderItem,
    UserRole, OrderStatus, ProductCategory
)
from app.seed import seed

print("⏳ Creating tables...")
Base.metadata.create_all(bind=engine)
print("✅ Tables created successfully!")

print("⏳ Seeding data...")
seed()
