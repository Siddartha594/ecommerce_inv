import React, { useState, useMemo, useEffect } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Product, ProductCategory } from '../types';

const CATEGORIES: ProductCategory[] = ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports', 'Toys', 'Beauty', 'Automotive'];
const COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#3b82f6','#8b5cf6','#ec4899','#14b8a6'];

interface ProductForm {
  name: string; sku: string; category: string;
  price: string; cost_price: string; description: string;
  image_url: string; is_active: boolean;
}
interface FormErrors { name: string; sku: string; price: string; cost_price: string; description: string; }

const EMPTY_FORM: ProductForm = { name: '', sku: '', category: 'Electronics', price: '', cost_price: '', description: '', image_url: '', is_active: true };
const EMPTY_ERRORS: FormErrors = { name: '', sku: '', price: '', cost_price: '', description: '' };

export default function ProductsPage() {
  const { hasAccess } = useAuth();
  const { products, fetchProducts, addProduct, updateProduct, deleteProduct } = useData();
  const canEdit = hasAccess(['admin', 'inventory_manager']);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const [search, setSearch]             = useState('');
  const [catFilter, setCatFilter]       = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy]             = useState('name');
  const [sortDir, setSortDir]           = useState('asc');
  const [modal, setModal]               = useState<string | null>(null);
  const [selected, setSelected]         = useState<Product | null>(null);
  const [form, setForm]                 = useState<ProductForm>(EMPTY_FORM);
  const [errors, setErrors]             = useState<FormErrors>(EMPTY_ERRORS);
  const [saveError, setSaveError]       = useState<string | null>(null);

  function getField(obj: Product, key: string): unknown {
    const plain: Record<string, unknown> = JSON.parse(JSON.stringify(obj));
    return plain[key];
  }

  const filtered = useMemo(() => {
    const list = products.filter(p => {
      const q = search.toLowerCase();
      return (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
        && (!catFilter || p.category === catFilter)
        && (!statusFilter || (statusFilter === 'active' ? p.is_active : !p.is_active));
    });
    return list.slice().sort((a, b) => {
      const av = getField(a, sortBy);
      const bv = getField(b, sortBy);
      const cmp = typeof av === 'string' ? String(av).localeCompare(String(bv)) : Number(av) - Number(bv);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [products, search, catFilter, statusFilter, sortBy, sortDir]);

  function toggleSort(col: string) {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(col); setSortDir('asc'); }
  }

  function openAdd()        { setForm(EMPTY_FORM); setErrors(EMPTY_ERRORS); setSaveError(null); setModal('add'); }
  function openEdit(p: Product) { setSelected(p); setForm({ name: p.name, sku: p.sku, category: p.category, price: String(p.price), cost_price: String(p.cost_price), description: p.description, image_url: p.image_url, is_active: p.is_active }); setErrors(EMPTY_ERRORS); setSaveError(null); setModal('edit'); }
  function openView(p: Product) { setSelected(p); setModal('view'); }

  function validate(): boolean {
    const e: FormErrors = { name: '', sku: '', price: '', cost_price: '', description: '' };
    let valid = true;
    if (!form.name.trim())        { e.name        = 'Name is required';        valid = false; }
    if (!form.sku.trim())         { e.sku         = 'SKU is required';         valid = false; }
    if (!form.price.trim() || Number(form.price) <= 0)      { e.price      = 'Price must be > 0';      valid = false; }
    if (!form.cost_price.trim() || Number(form.cost_price) <= 0) { e.cost_price = 'Cost price must be > 0'; valid = false; }
    if (!form.description.trim()) { e.description = 'Description is required'; valid = false; }
    setErrors(e);
    return valid;
  }

  function handleSave() {
    if (!validate()) return;
    setSaveError(null);
    const payload = {
      ...form,
      price: Number(form.price),
      cost_price: Number(form.cost_price),
    };
    const promise = modal === 'add' ? addProduct(payload) : updateProduct(selected ? selected.id : '', payload);
    promise.then(() => setModal(null)).catch((err) => setSaveError(err.message || 'Failed to save product'));
  }

  function handleDelete(id: string) {
    if (window.confirm('Delete this product?')) deleteProduct(id);
  }

  function setField(k: string, v: string | number | boolean) {
    setForm(f => ({ ...f, [k]: v }));
    if (k !== 'is_active' && k !== 'image_url') setErrors(e => ({ ...e, [k]: '' }));
  }

  function sortIcon(col: string) { return sortBy === col ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''; }

  return (
    <Layout title="Products" actions={canEdit ? <button className="btn btn-primary" onClick={openAdd}><i className="fas fa-plus" /> Add Product</button> : null}>
      <div className="filters-row">
        <div className="search-bar">
          <i className="fas fa-search" />
          <input placeholder="Search name or SKU..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <span className="text-muted text-sm">{filtered.length} products</span>
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => toggleSort('name')}>Product{sortIcon('name')}</th>
                <th>SKU</th>
                <th className="sortable" onClick={() => toggleSort('category')}>Category{sortIcon('category')}</th>
                <th className="sortable" onClick={() => toggleSort('price')}>Price{sortIcon('price')}</th>
                <th>Cost</th><th>Margin</th><th>Status</th>
                {canEdit && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={8}><div className="empty-state"><i className="fas fa-box" /><p>No products found</p></div></td></tr>
                : filtered.map((p, i) => {
                  const margin = ((p.price - p.cost_price) / p.price * 100).toFixed(1);
                  return (
                    <tr key={p.id} style={{ opacity: p.is_active ? 1 : 0.5 }}>
                      <td>
                        <div className="emp-cell">
                          <div className="avatar-sm" style={{ background: COLORS[i % COLORS.length] }}>{p.name[0]}</div>
                          <div>
                            <div className="fw-600" style={{ cursor: 'pointer', color: 'var(--primary)' }} onClick={() => openView(p)}>{p.name}</div>
                            <div className="text-muted text-sm">{p.id}</div>
                          </div>
                        </div>
                      </td>
                      <td><span className="tag">{p.sku}</span></td>
                      <td>{p.category}</td>
                      <td className="fw-600">{p.is_active ? '$' + Number(p.price).toFixed(2) : '—'}</td>
                      <td className="text-muted">{p.is_active ? '$' + Number(p.cost_price).toFixed(2) : '—'}</td>
                      <td>{p.is_active ? <span className="text-success fw-600">{margin}%</span> : <span className="text-muted">—</span>}</td>
                      <td><span className={'badge badge-' + (p.is_active ? 'active' : 'inactive')}>{p.is_active ? 'Active' : 'Inactive'}</span></td>
                      {canEdit && (
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn-icon-only" onClick={() => openEdit(p)}><i className="fas fa-edit" /></button>
                            <button className="btn-icon-only danger" onClick={() => handleDelete(p.id)}><i className="fas fa-trash" /></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              }
            </tbody>
          </table>
        </div>
      </div>

      {(modal === 'add' || modal === 'edit') && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <h3>{modal === 'add' ? 'Add Product' : 'Edit Product'}</h3>
              <button className="modal-close" onClick={() => setModal(null)}><i className="fas fa-times" /></button>
            </div>
            <div className="modal-body">
              {saveError && <div className="alert alert-danger" style={{ marginBottom: 12 }}><i className="fas fa-exclamation-circle" /> {saveError}</div>}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Product Name *</label>
                  <input className={'form-control' + (errors.name ? ' error' : '')} value={form.name} onChange={e => setField('name', e.target.value)} placeholder="e.g. iPhone 15 Pro" />
                  {errors.name && <span className="form-error">{errors.name}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">SKU *</label>
                  <input className={'form-control' + (errors.sku ? ' error' : '')} value={form.sku} onChange={e => setField('sku', e.target.value)} placeholder="e.g. APPL-IP15P" />
                  {errors.sku && <span className="form-error">{errors.sku}</span>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-control" value={form.category} onChange={e => setField('category', e.target.value)}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={form.is_active ? 'active' : 'inactive'} onChange={e => setField('is_active', e.target.value === 'active')}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Selling Price ($) *</label>
                  <input type="number" className={'form-control' + (errors.price ? ' error' : '')} value={form.price} onChange={e => setField('price', e.target.value)} min="0" step="0.01" />
                  {errors.price && <span className="form-error">{errors.price}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Cost Price ($) *</label>
                  <input type="number" className={'form-control' + (errors.cost_price ? ' error' : '')} value={form.cost_price} onChange={e => setField('cost_price', e.target.value)} min="0" step="0.01" />
                  {errors.cost_price && <span className="form-error">{errors.cost_price}</span>}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea className={'form-control' + (errors.description ? ' error' : '')} rows={3} value={form.description} onChange={e => setField('description', e.target.value)} placeholder="Product description..." style={{ resize: 'vertical' }} />
                {errors.description && <span className="form-error">{errors.description}</span>}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}><i className="fas fa-save" /> {modal === 'add' ? 'Add Product' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}

      {modal === 'view' && selected && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className="modal">
            <div className="modal-header">
              <h3>Product Details</h3>
              <button className="modal-close" onClick={() => setModal(null)}><i className="fas fa-times" /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {[
                  ['ID', selected.id], ['SKU', selected.sku], ['Category', selected.category],
                  ['Price', selected.is_active ? '$' + Number(selected.price).toFixed(2) : '—'],
                  ['Cost Price', selected.is_active ? '$' + Number(selected.cost_price).toFixed(2) : '—'],
                  ['Margin', selected.is_active ? ((selected.price - selected.cost_price) / selected.price * 100).toFixed(1) + '%' : '—'],
                  ['Created', selected.created_at], ['Status', selected.is_active ? 'Active' : 'Inactive'],
                ].map((item) => (
                  <div key={item[0]}>
                    <div className="text-muted text-sm" style={{ textTransform: 'uppercase', letterSpacing: '.4px', fontWeight: 600 }}>{item[0]}</div>
                    <div className="fw-600 mt-4">{item[1]}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 16 }}>
                <div className="text-muted text-sm" style={{ textTransform: 'uppercase', letterSpacing: '.4px', fontWeight: 600 }}>Description</div>
                <div className="mt-4">{selected.description}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
