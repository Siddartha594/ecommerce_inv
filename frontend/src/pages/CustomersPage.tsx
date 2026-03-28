import React, { useState, useMemo, useEffect } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Customer } from '../types';

const COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#3b82f6','#8b5cf6','#ec4899','#14b8a6'];

type ModalMode = 'view' | 'edit' | null;
interface CustomerForm { name: string; email: string; phone: string; address: string; is_active: boolean; }
interface FormErrors   { name: string; email: string; phone: string; address: string; }

export default function CustomersPage() {
  const { hasAccess } = useAuth();
  const { customers, orders, fetchCustomers, fetchOrders, updateCustomer } = useData();
  const canEdit = hasAccess(['admin']);

  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected]         = useState<Customer | null>(null);
  const [modal, setModal]               = useState<ModalMode>(null);
  const [form, setForm]                 = useState<CustomerForm>({ name: '', email: '', phone: '', address: '', is_active: true });
  const [errors, setErrors]             = useState<FormErrors>({ name: '', email: '', phone: '', address: '' });

  useEffect(() => { fetchCustomers(); fetchOrders(); }, [fetchCustomers, fetchOrders]);

  const filtered = useMemo(() => {
    return customers.filter(c => {
      const q = search.toLowerCase();
      return (!q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || (c.phone && c.phone.includes(q)))
        && (!statusFilter || (statusFilter === 'active' ? c.is_active : !c.is_active));
    });
  }, [customers, search, statusFilter]);

  function openView(c: Customer) { setSelected(c); setModal('view'); }
  function openEdit(c: Customer) {
    setSelected(c);
    setForm({ name: c.name, email: c.email, phone: c.phone, address: c.address, is_active: c.is_active });
    setErrors({ name: '', email: '', phone: '', address: '' });
    setModal('edit');
  }

  function validate(): boolean {
    const e: FormErrors = { name: '', email: '', phone: '', address: '' };
    let valid = true;
    if (!form.name.trim())    { e.name    = 'Name is required';    valid = false; }
    if (!form.email.trim())   { e.email   = 'Email is required';   valid = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { e.email = 'Invalid email'; valid = false; }
    if (!form.phone.trim())   { e.phone   = 'Phone is required';   valid = false; }
    if (!form.address.trim()) { e.address = 'Address is required'; valid = false; }
    setErrors(e);
    return valid;
  }

  function handleSave() {
    if (!validate() || !selected) return;
    updateCustomer(selected.id, form);
    setModal(null);
  }

  function setField(k: string, v: string | boolean) {
    setForm(f => ({ ...f, [k]: v }));
    if (k !== 'is_active') setErrors(e => ({ ...e, [k]: '' }));
  }

  function customerOrders(id: string) { return orders.filter(o => o.customer_id === id); }
  function avatarText(name: string)   { return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase(); }

  return (
    <Layout title="Customers">
      <div className="filters-row">
        <div className="search-bar">
          <i className="fas fa-search" />
          <input placeholder="Search name, email or phone..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <span className="text-muted text-sm">{filtered.length} customers</span>
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr><th>Customer</th><th>Phone</th><th>Orders</th><th>Total Spent</th><th>Joined</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={7}><div className="empty-state"><i className="fas fa-users" /><p>No customers found</p></div></td></tr>
                : filtered.map((c, i) => (
                  <tr key={c.id}>
                    <td>
                      <div className="emp-cell">
                        <div className="avatar-sm" style={{ background: COLORS[i % COLORS.length] }}>{avatarText(c.name)}</div>
                        <div>
                          <div className="fw-600" style={{ cursor: 'pointer', color: 'var(--primary)' }} onClick={() => openView(c)}>{c.name}</div>
                          <div className="text-muted text-sm">{c.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-muted">{c.phone}</td>
                    <td><span className="fw-600">{c.total_orders}</span></td>
                    <td className="fw-600 text-success">${Number(c.total_spent).toLocaleString()}</td>
                    <td className="text-muted text-sm">{c.joined_at}</td>
                    <td><span className={'badge badge-' + (c.is_active ? 'active' : 'inactive')}>{c.is_active ? 'Active' : 'Inactive'}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn-icon-only" onClick={() => openView(c)}><i className="fas fa-eye" /></button>
                        {canEdit && <button className="btn-icon-only" onClick={() => openEdit(c)}><i className="fas fa-edit" /></button>}
                      </div>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>

      {modal === 'view' && selected && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <h3>Customer Profile</h3>
              <button className="modal-close" onClick={() => setModal(null)}><i className="fas fa-times" /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
                <div className="avatar-sm" style={{ width: 56, height: 56, fontSize: 18, background: COLORS[0] }}>{avatarText(selected.name)}</div>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{selected.name}</div>
                  <div className="text-muted text-sm">{selected.email}</div>
                  <div className="mt-4"><span className={'badge badge-' + (selected.is_active ? 'active' : 'inactive')}>{selected.is_active ? 'Active' : 'Inactive'}</span></div>
                </div>
                <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--success)' }}>${Number(selected.total_spent).toLocaleString()}</div>
                  <div className="text-muted text-sm">Total Spent</div>
                </div>
              </div>
              <div className="grid-2" style={{ marginBottom: 20 }}>
                {[
                  ['Phone', selected.phone], ['Address', selected.address],
                  ['Total Orders', String(selected.total_orders)], ['Member Since', selected.joined_at]
                ].map((item) => (
                  <div key={item[0]}>
                    <div className="text-muted text-sm" style={{ textTransform: 'uppercase', fontWeight: 600 }}>{item[0]}</div>
                    <div className="fw-600 mt-4">{item[1]}</div>
                  </div>
                ))}
              </div>
              <div>
                <div className="text-muted text-sm" style={{ textTransform: 'uppercase', fontWeight: 600, marginBottom: 10 }}>Recent Orders</div>
                {customerOrders(selected.id).length === 0
                  ? <p className="text-muted text-sm">No orders yet</p>
                  : (
                    <table className="data-table" style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                      <thead><tr><th>Order ID</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
                      <tbody>
                        {customerOrders(selected.id).map(o => (
                          <tr key={o.id}>
                            <td className="fw-600">{o.id}</td>
                            <td>${Number(o.total_amount).toFixed(2)}</td>
                            <td><span className={'badge badge-' + o.status}>{o.status}</span></td>
                            <td className="text-muted text-sm">{o.created_at}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                }
              </div>
            </div>
          </div>
        </div>
      )}

      {modal === 'edit' && selected && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className="modal">
            <div className="modal-header">
              <h3>Edit Customer</h3>
              <button className="modal-close" onClick={() => setModal(null)}><i className="fas fa-times" /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className={'form-control' + (errors.name ? ' error' : '')} value={form.name} onChange={e => setField('name', e.target.value)} />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" className={'form-control' + (errors.email ? ' error' : '')} value={form.email} onChange={e => setField('email', e.target.value)} />
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input className={'form-control' + (errors.phone ? ' error' : '')} value={form.phone} onChange={e => setField('phone', e.target.value)} />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Address *</label>
                <textarea className={'form-control' + (errors.address ? ' error' : '')} rows={2} value={form.address} onChange={e => setField('address', e.target.value)} style={{ resize: 'vertical' }} />
                {errors.address && <span className="form-error">{errors.address}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-control" value={form.is_active ? 'active' : 'inactive'} onChange={e => setField('is_active', e.target.value === 'active')}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}><i className="fas fa-save" /> Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
