import React, { useState, useMemo, useEffect } from 'react';
import Layout from '../components/Layout';
import { useData } from '../context/DataContext';
import { InventoryItem } from '../types';

export default function InventoryPage() {
  const { inventory, fetchInventory, updateInventory } = useData();
  const [search, setSearch]           = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [modal, setModal]             = useState<InventoryItem | null>(null);
  const [qty, setQty]                 = useState('');
  const [qtyError, setQtyError]       = useState('');

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const filtered = useMemo(() => {
    return inventory.filter(item => {
      const q = search.toLowerCase();
      const matchSearch = !q || (item.product && (item.product.name.toLowerCase().includes(q) || item.product.sku.toLowerCase().includes(q)));
      const stockStatus = item.quantity === 0 ? 'out' : item.quantity <= item.reorder_level ? 'low' : 'ok';
      return matchSearch && (!stockFilter || stockFilter === stockStatus);
    });
  }, [inventory, search, stockFilter]);

  const outCount = inventory.filter(i => i.quantity === 0).length;
  const lowCount = inventory.filter(i => i.quantity > 0 && i.quantity <= i.reorder_level).length;
  const okCount  = inventory.filter(i => i.quantity > i.reorder_level).length;

  function openUpdate(item: InventoryItem) { setModal(item); setQty(String(item.quantity)); setQtyError(''); }

  function handleUpdate() {
    if (!modal) return;
    if (!qty.trim()) { setQtyError('Quantity is required'); return; }
    const parsedQty = Number(qty);
    if (!Number.isInteger(parsedQty) || parsedQty < 0) { setQtyError('Quantity cannot be negative'); return; }
    updateInventory(modal.id, parsedQty);
    setModal(null);
  }

  function stockBadge(quantity: number, reorderLevel: number): React.ReactElement {
    if (quantity === 0)           return <span className="badge badge-out">Out of Stock</span>;
    if (quantity <= reorderLevel) return <span className="badge badge-low">Low Stock</span>;
    return <span className="badge badge-ok">In Stock</span>;
  }

  return (
    <Layout title="Inventory">
      {outCount > 0 && <div className="alert alert-danger"><i className="fas fa-exclamation-circle" /> {outCount} product(s) are out of stock.</div>}
      {lowCount > 0 && <div className="alert alert-warning"><i className="fas fa-exclamation-triangle" /> {lowCount} product(s) are below reorder level.</div>}

      <div className="stats-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card green"><div className="stat-icon"><i className="fas fa-check-circle" /></div><div className="stat-info"><div className="stat-value">{okCount}</div><div className="stat-label">In Stock</div></div></div>
        <div className="stat-card orange"><div className="stat-icon"><i className="fas fa-exclamation-triangle" /></div><div className="stat-info"><div className="stat-value">{lowCount}</div><div className="stat-label">Low Stock</div></div></div>
        <div className="stat-card red"><div className="stat-icon"><i className="fas fa-times-circle" /></div><div className="stat-info"><div className="stat-value">{outCount}</div><div className="stat-label">Out of Stock</div></div></div>
        <div className="stat-card blue"><div className="stat-icon"><i className="fas fa-boxes" /></div><div className="stat-info"><div className="stat-value">{inventory.reduce((s, i) => s + i.quantity, 0)}</div><div className="stat-label">Total Units</div></div></div>
      </div>

      <div className="filters-row">
        <div className="search-bar">
          <i className="fas fa-search" />
          <input placeholder="Search product..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={stockFilter} onChange={e => setStockFilter(e.target.value)}>
          <option value="">All Stock Status</option>
          <option value="ok">In Stock</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
        <span className="text-muted text-sm">{filtered.length} items</span>
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr><th>Product</th><th>SKU</th><th>Location</th><th>Quantity</th><th>Reorder Level</th><th>Status</th><th>Last Updated</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={8}><div className="empty-state"><i className="fas fa-warehouse" /><p>No inventory items found</p></div></td></tr>
                : filtered.map(item => (
                  <tr key={item.id}>
                    <td>
                      <div className="fw-600">{item.product ? item.product.name : 'Unknown'}</div>
                      <div className="text-muted text-sm">{item.product ? item.product.category : ''}</div>
                    </td>
                    <td><span className="tag">{item.product ? item.product.sku : ''}</span></td>
                    <td><i className="fas fa-map-marker-alt" style={{ color: 'var(--text-muted)', marginRight: 6 }} />{item.warehouse_location}</td>
                    <td>
                      <span className="fw-600" style={{ color: item.quantity === 0 ? 'var(--danger)' : item.quantity <= item.reorder_level ? 'var(--warning)' : 'var(--success)' }}>
                        {item.quantity}
                      </span>
                    </td>
                    <td className="text-muted">{item.reorder_level}</td>
                    <td>{stockBadge(item.quantity, item.reorder_level)}</td>
                    <td className="text-muted text-sm">{item.last_updated}</td>
                    <td><button className="btn-icon-only" onClick={() => openUpdate(item)}><i className="fas fa-edit" /></button></td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className="modal">
            <div className="modal-header">
              <h3>Update Stock</h3>
              <button className="modal-close" onClick={() => setModal(null)}><i className="fas fa-times" /></button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 16, color: 'var(--text-muted)' }}>Updating stock for <strong>{modal.product ? modal.product.name : modal.product_id}</strong></p>
              <div className="form-group">
                <label className="form-label">New Quantity</label>
                <input type="number" className={'form-control' + (qtyError ? ' error' : '')} value={qty} onChange={e => { setQty(e.target.value); setQtyError(''); }} min="0" />
                {qtyError && <span className="form-error">{qtyError}</span>}
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-muted)' }}>
                <span>Current: <strong>{modal.quantity}</strong></span>
                <span>Reorder Level: <strong>{modal.reorder_level}</strong></span>
                <span>Location: <strong>{modal.warehouse_location}</strong></span>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}><i className="fas fa-save" /> Update Stock</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
