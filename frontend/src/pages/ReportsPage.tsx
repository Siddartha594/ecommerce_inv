import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { api } from '../api/client';
import { ReportData, OrderStatus } from '../types';

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: '#f59e0b', processing: '#3b82f6', shipped: '#0284c7',
  delivered: '#10b981', cancelled: '#ef4444', refunded: '#7c3aed',
};
const CAT_COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#3b82f6','#8b5cf6'];

export default function ReportsPage() {
  const [report, setReport]   = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [period, setPeriod]   = useState('6m');

  useEffect(() => {
    setLoading(true);
    api.get<ReportData>('/reports')
      .then(data => { setReport(data); setError(null); })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Layout title="Reports & Analytics"><div className="empty-state"><i className="fas fa-spinner fa-spin" /><p>Loading reports...</p></div></Layout>;
  if (error)   return <Layout title="Reports & Analytics"><div className="alert alert-danger"><i className="fas fa-exclamation-circle" /> Failed to load reports: {error}</div></Layout>;
  if (!report) return null;

  const maxRevenue      = Math.max(...report.monthly_sales.map(m => m.revenue)) || 1;
  const maxOrders       = Math.max(...report.monthly_sales.map(m => m.orders))  || 1;
  const totalCatRevenue = report.category_revenue.reduce((s, c) => s + c.revenue, 0) || 1;

  return (
    <Layout
      title="Reports & Analytics"
      actions={
        <div style={{ display: 'flex', gap: 8 }}>
          {['1m','3m','6m','1y'].map(p => (
            <button key={p} className={'btn btn-sm' + (period === p ? ' btn-primary' : ' btn-outline')} onClick={() => setPeriod(p)}>{p}</button>
          ))}
        </div>
      }
    >
      <div className="stats-grid">
        <div className="stat-card blue">
          <div className="stat-icon"><i className="fas fa-dollar-sign" /></div>
          <div className="stat-info"><div className="stat-value">${(report.total_revenue / 1000).toFixed(1)}k</div><div className="stat-label">Total Revenue</div></div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon"><i className="fas fa-shopping-cart" /></div>
          <div className="stat-info"><div className="stat-value">{report.total_orders}</div><div className="stat-label">Total Orders</div></div>
        </div>
        <div className="stat-card orange">
          <div className="stat-icon"><i className="fas fa-users" /></div>
          <div className="stat-info"><div className="stat-value">{report.total_customers}</div><div className="stat-label">Customers</div></div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon"><i className="fas fa-box" /></div>
          <div className="stat-info"><div className="stat-value">{report.total_products}</div><div className="stat-label">Products</div></div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header"><h2>Revenue vs Orders</h2></div>
          <div className="card-body">
            <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}><div style={{ width: 12, height: 12, borderRadius: 2, background: 'var(--primary)' }} /> Revenue</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}><div style={{ width: 12, height: 12, borderRadius: 2, background: 'var(--success)' }} /> Orders</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 180 }}>
              {report.monthly_sales.map(m => (
                <div key={m.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                  <div style={{ width: '100%', display: 'flex', gap: 2, alignItems: 'flex-end', flex: 1 }}>
                    <div style={{ flex: 1, background: 'var(--primary)', borderRadius: '3px 3px 0 0', height: (m.revenue / maxRevenue * 100) + '%', opacity: .85 }} title={'$' + m.revenue.toLocaleString()} />
                    <div style={{ flex: 1, background: 'var(--success)', borderRadius: '3px 3px 0 0', height: (m.orders / maxOrders * 100) + '%', opacity: .85 }} title={m.orders + ' orders'} />
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{m.month}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h2>Order Status</h2></div>
          <div className="card-body">
            {report.orders_by_status.map(s => (
              <div key={s.status} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                  <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{s.status}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{s.count} ({report.total_orders ? (s.count / report.total_orders * 100).toFixed(1) : 0}%)</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: (report.total_orders ? s.count / report.total_orders * 100 : 0) + '%', background: STATUS_COLORS[s.status] || '#999' }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h2>Revenue by Category</h2></div>
          <div className="card-body">
            {report.category_revenue.map((c, i) => (
              <div key={c.category} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: CAT_COLORS[i % CAT_COLORS.length], display: 'inline-block' }} />
                    {c.category}
                  </span>
                  <span style={{ fontWeight: 600 }}>${Number(c.revenue).toLocaleString()}</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: (c.revenue / totalCatRevenue * 100) + '%', background: CAT_COLORS[i % CAT_COLORS.length] }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h2>Top Products</h2></div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead><tr><th>#</th><th>Product</th><th>Sales</th><th>Revenue</th></tr></thead>
              <tbody>
                {report.top_products.map((p, i) => (
                  <tr key={p.name}>
                    <td><div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>{i + 1}</div></td>
                    <td className="fw-600">{p.name}</td>
                    <td>{p.sales} units</td>
                    <td className="fw-600 text-success">${Number(p.revenue).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
