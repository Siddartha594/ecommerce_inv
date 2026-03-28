from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer
from .database import engine, Base
from .seed import seed
from .routers import auth, products, inventory, orders, customers, reports, issues, cart, sessions

Base.metadata.create_all(bind=engine)
seed()

app = FastAPI(title="ShopFlow API", version="1.0.0", swagger_ui_parameters={"persistAuthorization": True})
security = HTTPBearer()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://127.0.0.1:3001"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"],
)

app.include_router(auth.router,       prefix="/api/auth",      tags=["Auth"])
app.include_router(products.router,   prefix="/api/products",  tags=["Products"])
app.include_router(inventory.router,  prefix="/api/inventory", tags=["Inventory"])
app.include_router(orders.router,     prefix="/api/orders",    tags=["Orders"])
app.include_router(customers.router,  prefix="/api/customers", tags=["Customers"])
app.include_router(reports.router,    prefix="/api/reports",   tags=["Reports"])
app.include_router(issues.router,     prefix="/api/issues",    tags=["Issues"])
app.include_router(cart.router,       prefix="/api/cart",      tags=["Cart"])
app.include_router(sessions.router,   prefix="/api/sessions",  tags=["Sessions"])

@app.get("/")
def root():
    return {"message": "ShopFlow API is running", "docs": "/docs"}
