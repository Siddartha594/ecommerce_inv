import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useData } from '../context/DataContext';
import { Order } from '../types';

const CATEGORIES = ['All', 'Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports', 'Toys', 'Beauty', 'Automotive'];

export default function ShopPage() {
  const { products, cart, orders, fetchProducts, fetchCart, fetchOrders, addCartItem, updateCartItem, removeCartItem, checkoutCart } = useData();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [shippingAddress, setShippingAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchProducts();
    fetchCart();
    fetchOrders();
  }, [fetchProducts, fetchCart, fetchOrders]);

  const visibleProducts = useMemo(() => {
    const query = search.toLowerCase();
    return products.filter((product) =>
      product.is_active &&
      (category === 'All' || product.category === category) &&
      (!query || product.name.toLowerCase().includes(query) || product.sku.toLowerCase().includes(query))
    );
  }, [products, search, category]);

  async function handleAddToCart(productId: string) {
    setMessage('');
    try {
      await addCartItem(productId, 1);
      setMessage('Cart updated in the database.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to update cart.');
    }
  }

  async function changeQuantity(cartItemId: number, nextQuantity: number) {
    setMessage('');
    try {
      if (nextQuantity <= 0) {
        await removeCartItem(cartItemId);
      } else {
        await updateCartItem(cartItemId, nextQuantity);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to update cart.');
    }
  }

  async function handleCheckout() {
    if (!shippingAddress.trim()) {
      setMessage('Enter a shipping address before placing the order.');
      return;
    }
    setSubmitting(true);
    setMessage('');
    try {
      const order = await checkoutCart({ shipping_address: shippingAddress.trim() });
      setShippingAddress('');
      setMessage('Order ' + order.id + ' was placed successfully.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Checkout failed.');
    }
    setSubmitting(false);
  }

  const recentOrders: Order[] = orders.slice(0, 4);
  const cartCount = cart.total_items;
  const cartTotal = cart.total_amount;

  return (
    <Layout
      title="Shop"
      actions={<Link className="btn btn-primary" to="/report-issue"><i className="fas fa-flag" /> Report Issue</Link>}
    >
      <div className="stats-grid">
        <div className="stat-card blue">
          <div className="stat-icon"><i className="fas fa-store" /></div>
          <div className="stat-info">
            <div className="stat-value">{visibleProducts.length}</div>
            <div className="stat-label">Available Products</div>
          </div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon"><i className="fas fa-shopping-basket" /></div>
          <div className="stat-info">
            <div className="stat-value">{cartCount}</div>
            <div className="stat-label">Items In Cart</div>
          </div>
        </div>
        <div className="stat-card orange">
          <div className="stat-icon"><i className="fas fa-receipt" /></div>
          <div className="stat-info">
            <div className="stat-value">${cartTotal.toFixed(2)}</div>
            <div className="stat-label">Cart Total</div>
          </div>
        </div>
      </div>

      <div className="filters-row">
        <div className="search-bar">
          <i className="fas fa-search" />
          <input placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <span className="text-muted text-sm">{cartCount} selected</span>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header"><h2>Products</h2></div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              {visibleProducts.map((product) => (
                <div key={product.id} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 16, background: 'var(--surface)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
                    <div>
                      <div className="fw-600">{product.name}</div>
                      <div className="text-muted text-sm">{product.sku}</div>
                    </div>
                    <span className="badge badge-active">{product.category}</span>
                  </div>
                  <div className="text-muted text-sm" style={{ minHeight: 38 }}>{product.description}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
                    <div style={{ fontSize: 18, fontWeight: 700 }}>${Number(product.price).toFixed(2)}</div>
                    <button className="btn btn-primary btn-sm" onClick={() => handleAddToCart(product.id)}>
                      <i className="fas fa-cart-plus" /> Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {visibleProducts.length === 0 && <div className="empty-state"><i className="fas fa-box-open" /><p>No products match your filters</p></div>}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h2>Cart</h2></div>
          <div className="card-body">
            {cart.items.length === 0 && <div className="empty-state"><i className="fas fa-shopping-cart" /><p>Your cart is empty</p></div>}
            {cart.items.map((item) => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
                <div style={{ flex: 1 }}>
                  <div className="fw-600">{item.product.name}</div>
                  <div className="text-muted text-sm">${Number(item.product.price).toFixed(2)} each</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button className="btn-icon-only" onClick={() => changeQuantity(item.id, item.quantity - 1)}><i className="fas fa-minus" /></button>
                  <span className="fw-600">{item.quantity}</span>
                  <button className="btn-icon-only" onClick={() => changeQuantity(item.id, item.quantity + 1)}><i className="fas fa-plus" /></button>
                </div>
              </div>
            ))}
            {cart.items.length > 0 && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontWeight: 700 }}>
                  <span>Total</span>
                  <span>${cartTotal.toFixed(2)}</span>
                </div>
                <div className="form-group" style={{ marginTop: 16 }}>
                  <label className="form-label">Shipping Address</label>
                  <textarea className="form-control" rows={4} value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} placeholder="Enter your delivery address" />
                </div>
                <button className="btn btn-primary" style={{ marginTop: 8, width: '100%' }} disabled={submitting} onClick={handleCheckout}>
                  <i className="fas fa-credit-card" /> {submitting ? 'Placing Order...' : 'Buy Now'}
                </button>
              </>
            )}
            {message && <p className="text-muted text-sm" style={{ marginTop: 12 }}>{message}</p>}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2>Recent Orders</h2>
            <Link to="/orders" style={{ fontSize: 12, color: 'var(--primary)', textDecoration: 'none' }}>View all</Link>
          </div>
          <div className="card-body">
            {recentOrders.length === 0 && <div className="empty-state"><i className="fas fa-bag-shopping" /><p>No orders placed yet</p></div>}
            {recentOrders.map((order) => (
              <div key={order.id} style={{ borderBottom: '1px solid var(--border)', paddingBottom: 12, marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span className="fw-600">{order.id}</span>
                  <span className={'badge badge-' + order.status}>{order.status}</span>
                </div>
                <div className="text-muted text-sm" style={{ marginTop: 6 }}>{order.items.length} item(s) • ${Number(order.total_amount).toFixed(2)}</div>
                <div className="text-muted text-sm">{order.created_at}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
