from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from datetime import date
from ..database import get_db
from ..models import Order, Product, Customer, Inventory, OrderItem, OrderStatus, UserRole, User
from ..schemas import ReportSummary
from ..auth import require_roles

router = APIRouter()

@router.get("", response_model=ReportSummary)
def get_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.sales_manager))
):
    total_revenue   = db.query(func.sum(Order.total_amount)).filter(Order.status != OrderStatus.cancelled).scalar() or 0
    total_orders    = db.query(func.count(Order.id)).scalar() or 0
    total_products  = db.query(func.count(Product.id)).scalar() or 0
    total_customers = db.query(func.count(Customer.id)).scalar() or 0
    low_stock       = db.query(Inventory).filter(Inventory.quantity > 0, Inventory.quantity <= Inventory.reorder_level).count()
    out_of_stock    = db.query(Inventory).filter(Inventory.quantity == 0).count()

    # Growth: compare current month vs previous month
    today = date.today()
    cur_m, cur_y = today.month, today.year
    prev_m, prev_y = (cur_m - 1, cur_y) if cur_m > 1 else (12, cur_y - 1)

    def month_revenue(m, y):
        return db.query(func.sum(Order.total_amount)).filter(
            Order.status != OrderStatus.cancelled,
            extract('month', Order.created_at) == m,
            extract('year',  Order.created_at) == y
        ).scalar() or 0

    def month_orders(m, y):
        return db.query(func.count(Order.id)).filter(
            extract('month', Order.created_at) == m,
            extract('year',  Order.created_at) == y
        ).scalar() or 0

    cur_rev  = month_revenue(cur_m, cur_y)
    prev_rev = month_revenue(prev_m, prev_y)
    cur_ord  = month_orders(cur_m, cur_y)
    prev_ord = month_orders(prev_m, prev_y)

    revenue_growth = round((cur_rev - prev_rev) / prev_rev * 100, 1) if prev_rev else None
    orders_growth  = round((cur_ord - prev_ord) / prev_ord * 100, 1) if prev_ord else None

    orders_by_status = [
        {"status": s.value, "count": db.query(func.count(Order.id)).filter(Order.status == s).scalar() or 0}
        for s in OrderStatus
    ]

    category_revenue = db.query(
        Product.category, func.sum(OrderItem.quantity * OrderItem.unit_price).label("revenue")
    ).join(OrderItem, OrderItem.product_id == Product.id)\
     .join(Order, Order.id == OrderItem.order_id)\
     .filter(Order.status != OrderStatus.cancelled)\
     .group_by(Product.category).all()

    top_products = db.query(
        Product.name,
        func.sum(OrderItem.quantity).label("sales"),
        func.sum(OrderItem.quantity * OrderItem.unit_price).label("revenue")
    ).join(OrderItem, OrderItem.product_id == Product.id)\
     .group_by(Product.name)\
     .order_by(func.sum(OrderItem.quantity * OrderItem.unit_price).desc())\
     .limit(5).all()

    monthly_sales = db.query(
        func.to_char(Order.created_at, 'Mon').label("month"),
        func.sum(Order.total_amount).label("revenue"),
        func.count(Order.id).label("orders")
    ).filter(Order.status != OrderStatus.cancelled)\
     .group_by(func.to_char(Order.created_at, 'Mon'))\
     .order_by(func.min(Order.created_at)).all()

    return {
        "total_revenue":      float(total_revenue),
        "total_orders":       total_orders,
        "total_products":     total_products,
        "total_customers":    total_customers,
        "low_stock_count":    low_stock,
        "out_of_stock_count": out_of_stock,
        "revenue_growth":     revenue_growth,
        "orders_growth":      orders_growth,
        "orders_by_status":   orders_by_status,
        "category_revenue":   [{"category": str(r.category.value), "revenue": float(r.revenue)} for r in category_revenue],
        "top_products":       [{"name": r.name, "sales": int(r.sales), "revenue": float(r.revenue)} for r in top_products],
        "monthly_sales":      [{"month": r.month, "revenue": float(r.revenue), "orders": int(r.orders)} for r in monthly_sales],
    }
