import React, { useState, useMemo, useEffect } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Order, OrderStatus } from '../types';

const ALL_STATUSES: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: '#f59e0b', processing: '#3b82f6', shipped: '#0284c7',
  delivered: '#10b981', cancelled: '#ef4444', refunded: '#7c3aed',
};

export default function OrdersPage() {
  const { user } = useAuth();
  const { orders, fetchOrders, updateOrderStatus } = useData();
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected]         = useState<Order | null>(null);
  const [newStatus, setNewStatus] = useState('pending');

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const canUpdateStatus = user && (user.role === 'admin' || user.role === 'sales_manager' || user.role === 'support');

  const visibleOrders = useMemo(() => {
    return orders.filter(o => {
      const q = search.toLowerCase();
      return (!q || o.id.toLowerCase().includes(q) || o.customer_name.toLowerCase().includes(q) || o.customer_email.toLowerCase().includes(q))
        && (!statusFilter || o.status === statusFilter);
    });
  }, [orders, search, statusFilter]);

  function openDetail(o: Order) { setSelected(o); setNewStatus(o.status); }

  function handleStatusUpdate() {
    if (!selected) return;
    updateOrderStatus(selected.id, newStatus);
    setSelected(prev => prev ? { ...prev, status: newStatus } : null);
  }

  const statusCounts = ALL_STATUSES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = orders.filter(o => o.status === s).length;
    return acc;
  }, {});

  return (
    <Layout title="Orders">
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {ALL_STATUSES.map(s => (
          <button key={s} className={'btn btn-sm ' + (statusFilter === s ? 'btn-primary' : 'btn-outline')} onClick={() => setStatusFilter(f => f === s ? '' : s)}>
            <span style={{ textTransform: 'capitalize' }}>{s}</span>
            <span style={{ background: 'rgba(0,0,0,.1)', borderRadius: 10, padding: '1px 6px', fontSize: 11, marginLeft: 4 }}>{statusCounts[s]}</span>
          </button>
        ))}
      </div>

      <div className="filters-row">
        <div className="search-bar">
          <i className="fas fa-search" />
          <input placeholder="Search order ID or customer..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <span className="text-muted text-sm">{visibleOrders.length} orders</span>
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {visibleOrders.length === 0
                ? <tr><td colSpan={7}><div className="empty-state"><i className="fas fa-shopping-cart" /><p>No orders found</p></div></td></tr>
                : visibleOrders.map(o => (
                  <tr key={o.id}>
                    <td><span className="fw-600" style={{ color: 'var(--primary)', cursor: 'pointer' }} onClick={() => openDetail(o)}>{o.id}</span></td>
                    <td>
                      <div className="fw-600">{o.customer_name}</div>
                      <div className="text-muted text-sm">{o.customer_email}</div>
                    </td>
                    <td className="text-muted">{o.items ? o.items.length : 0} item(s)</td>
                    <td className="fw-600">${Number(o.total_amount).toFixed(2)}</td>
                    <td><span className={'badge badge-' + o.status}>{o.status}</span></td>
                    <td className="text-muted text-sm">{o.created_at}</td>
                    <td><button className="btn-icon-only" onClick={() => openDetail(o)}><i className="fas fa-eye" /></button></td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setSelected(null); }}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <h3>Order {selected.id}</h3>
              <button className="modal-close" onClick={() => setSelected(null)}><i className="fas fa-times" /></button>
            </div>
            <div className="modal-body">
              <div className="grid-2" style={{ marginBottom: 20 }}>
                <div>
                  <div className="text-muted text-sm" style={{ textTransform: 'uppercase', fontWeight: 600 }}>Customer</div>
                  <div className="fw-600 mt-4">{selected.customer_name}</div>
                  <div className="text-muted text-sm">{selected.customer_email}</div>
                </div>
                <div>
                  <div className="text-muted text-sm" style={{ textTransform: 'uppercase', fontWeight: 600 }}>Shipping Address</div>
                  <div className="mt-4">{selected.shipping_address}</div>
                </div>
                <div>
                  <div className="text-muted text-sm" style={{ textTransform: 'uppercase', fontWeight: 600 }}>Order Date</div>
                  <div className="fw-600 mt-4">{selected.created_at}</div>
                </div>
                <div>
                  <div className="text-muted text-sm" style={{ textTransform: 'uppercase', fontWeight: 600 }}>Status</div>
                  <div className="mt-4"><span className={'badge badge-' + selected.status}>{selected.status}</span></div>
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <div className="text-muted text-sm" style={{ textTransform: 'uppercase', fontWeight: 600, marginBottom: 10 }}>Order Items</div>
                <table className="data-table" style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                  <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>
                  <tbody>
                    {(selected.items || []).map(item => (
                      <tr key={item.product_id}>
                        <td>{item.product_name}</td>
                        <td>{item.quantity}</td>
                        <td>${Number(item.unit_price).toFixed(2)}</td>
                        <td className="fw-600">${(item.quantity * item.unit_price).toFixed(2)}</td>
                      </tr>
                    ))}
                    <tr>
                      <td colSpan={3} style={{ textAlign: 'right', fontWeight: 600 }}>Total</td>
                      <td className="fw-600" style={{ color: 'var(--primary)' }}>${Number(selected.total_amount).toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {canUpdateStatus && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', background: 'var(--surface2)', borderRadius: 8 }}>
                  <span className="fw-600" style={{ fontSize: 13 }}>Update Status:</span>
                  <select className="filter-select" value={newStatus} onChange={e => { setNewStatus(e.target.value); }}>
                    {ALL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button className="btn btn-primary btn-sm" onClick={handleStatusUpdate}><i className="fas fa-check" /> Apply</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
