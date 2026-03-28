import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { api } from '../api/client';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { ReportData, OrderStatus } from '../types';

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: '#f59e0b', processing: '#3b82f6', shipped: '#0284c7',
  delivered: '#10b981', cancelled: '#ef4444', refunded: '#7c3aed',
};

const ALL_STATUSES: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export default function DashboardPage() {
  const { user } = useAuth();
  const { orders, inventory, fetchOrders, fetchInventory } = useData();
  const [report, setReport] = useState<ReportData | null>(null);

  useEffect(() => {
    fetchOrders();
    fetchInventory();
    api.get<ReportData>('/reports').then(setReport).catch(() => {});
  }, [fetchOrders, fetchInventory]);

  const totalOrders  = orders.length;
  const lowStock     = inventory.filter(i => i.quantity <= i.reorder_level && i.quantity > 0).length;
  const outOfStock   = inventory.filter(i => i.quantity === 0).length;
  const recentOrders = orders.slice(0, 5);

  const totalRevenue   = report?.total_revenue   ?? 0;
  const totalCustomers = report?.total_customers ?? 0;
  const revenueGrowth  = report?.revenue_growth  ?? null;
  const ordersGrowth   = report?.orders_growth   ?? null;
  const monthlySales   = report?.monthly_sales   ?? [];
  const topProducts    = report?.top_products    ?? [];
  const maxRevenue     = monthlySales.length ? Math.max(...monthlySales.map(m => m.revenue)) : 1;

  const ordersByStatus = ALL_STATUSES.map(s => ({
    status: s,
    count: orders.filter(o => o.status === s).length,
  }));

  const isInventoryManager = user?.role === 'inventory_manager';

  return (
    <Layout title="Dashboard">
      <div className="stats-grid">
        {!isInventoryManager && (
          <div className="stat-card blue">
            <div className="stat-icon"><i className="fas fa-dollar-sign" /></div>
            <div className="stat-info">
              <div className="stat-value">${totalRevenue.toLocaleString()}</div>
              <div className="stat-label">Total Revenue</div>
            </div>
            {revenueGrowth != null && <span className="stat-trend up"><i className="fas fa-arrow-up" /> {revenueGrowth}%</span>}
          </div>
        )}
        <div className="stat-card green">
          <div className="stat-icon"><i className="fas fa-shopping-cart" /></div>
          <div className="stat-info">
            <div className="stat-value">{totalOrders.toLocaleString()}</div>
            <div className="stat-label">Total Orders</div>
          </div>
          {ordersGrowth != null && <span className="stat-trend up"><i className="fas fa-arrow-up" /> {ordersGrowth}%</span>}
        </div>
        <div className="stat-card orange">
          <div className="stat-icon"><i className={`fas ${isInventoryManager ? 'fa-boxes' : 'fa-users'}`} /></div>
          <div className="stat-info">
            <div className="stat-value">{isInventoryManager ? report?.total_products ?? 0 : totalCustomers}</div>
            <div className="stat-label">{isInventoryManager ? 'Products' : 'Customers'}</div>
          </div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon"><i className="fas fa-exclamation-triangle" /></div>
          <div className="stat-info">
            <div className="stat-value">{lowStock + outOfStock}</div>
            <div className="stat-label">Stock Alerts</div>
          </div>
          <span className="stat-trend down">{outOfStock} out</span>
        </div>
      </div>

      <div className="dashboard-grid">
        {!isInventoryManager && (
          <div className="card">
            <div className="card-header"><h2>Monthly Revenue</h2></div>
            <div className="card-body">
              <div className="bar-chart">
                {monthlySales.map(m => (
                  <div className="bar-group" key={m.month}>
                    <div className="bar-value">${(m.revenue / 1000).toFixed(0)}k</div>
                    <div className="bar" style={{ height: (m.revenue / maxRevenue * 100) + '%', background: 'var(--primary)', opacity: .85 }} title={'$' + m.revenue.toLocaleString()} />
                    <div className="bar-label">{m.month}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="card">
          <div className="card-header"><h2>Orders by Status</h2></div>
          <div className="card-body">
            {ordersByStatus.map(s => (
              <div key={s.status} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                  <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{s.status}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{s.count}</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: (totalOrders ? (s.count / totalOrders * 100) : 0) + '%', background: STATUS_COLORS[s.status] }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2>Recent Orders</h2>
            <a href="/orders" style={{ fontSize: 12, color: 'var(--primary)', textDecoration: 'none' }}>View all</a>
          </div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {recentOrders.map(o => (
                  <tr key={o.id}>
                    <td><span className="fw-600">{o.id}</span></td>
                    <td>{o.customer_name}</td>
                    <td className="fw-600">${Number(o.total_amount).toFixed(2)}</td>
                    <td><span className={'badge badge-' + o.status}>{o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {!isInventoryManager && (
          <div className="card">
            <div className="card-header"><h2>Top Products</h2></div>
            <div className="card-body">
              {topProducts.map((p, i) => (
                <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                  <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{i + 1}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.sales} sold</div>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--success)' }}>${p.revenue.toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
