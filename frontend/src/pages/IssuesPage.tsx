import React, { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout';
import { api } from '../api/client';
import { SupportIssue, IssueStatus } from '../types';

const STATUS_OPTIONS: IssueStatus[] = ['open', 'in_progress', 'resolved'];

export default function IssuesPage() {
  const [issues, setIssues] = useState<SupportIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<SupportIssue | null>(null);
  const [nextStatus, setNextStatus] = useState<IssueStatus>('open');

  useEffect(() => {
    setLoading(true);
    api.get<SupportIssue[]>('/issues')
      .then((data) => {
        setIssues(data);
        setError('');
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const visibleIssues = useMemo(() => issues.filter((issue) => !statusFilter || issue.status === statusFilter), [issues, statusFilter]);

  async function applyStatus() {
    if (!selected) return;
    try {
      const updated = await api.patch<SupportIssue>('/issues/' + selected.id, { status: nextStatus });
      setIssues((prev) => prev.map((issue) => issue.id === updated.id ? updated : issue));
      setSelected(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update issue');
    }
  }

  function openIssue(issue: SupportIssue) {
    setSelected(issue);
    setNextStatus(issue.status);
  }

  function handleStatusChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const selectedStatus = STATUS_OPTIONS.find((status) => status === event.target.value) || 'open';
    setNextStatus(selectedStatus);
  }

  if (loading) {
    return <Layout title="Issues"><div className="empty-state"><i className="fas fa-spinner fa-spin" /><p>Loading issues...</p></div></Layout>;
  }

  return (
    <Layout title="Issues">
      {error && <div className="alert alert-danger"><i className="fas fa-exclamation-circle" /> {error}</div>}

      <div className="stats-grid">
        {STATUS_OPTIONS.map((status) => (
          <div key={status} className="stat-card blue">
            <div className="stat-icon"><i className="fas fa-life-ring" /></div>
            <div className="stat-info">
              <div className="stat-value">{issues.filter((issue) => issue.status === status).length}</div>
              <div className="stat-label" style={{ textTransform: 'capitalize' }}>{status.replace('_', ' ')}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="filters-row">
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Issues</option>
          {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}
        </select>
        <span className="text-muted text-sm">{visibleIssues.length} issues</span>
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr><th>ID</th><th>Title</th><th>Reporter</th><th>Linked To</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody>
              {visibleIssues.length === 0
                ? <tr><td colSpan={7}><div className="empty-state"><i className="fas fa-life-ring" /><p>No issues found</p></div></td></tr>
                : visibleIssues.map((issue) => (
                  <tr key={issue.id}>
                    <td className="fw-600">{issue.id}</td>
                    <td>
                      <div className="fw-600">{issue.title}</div>
                      <div className="text-muted text-sm">{issue.description.slice(0, 80)}{issue.description.length > 80 ? '...' : ''}</div>
                    </td>
                    <td>
                      <div>{issue.reported_name}</div>
                      <div className="text-muted text-sm">{issue.reported_by}</div>
                    </td>
                    <td className="text-muted text-sm">
                      {issue.product_name ? issue.product_name : 'No product'}
                      <br />
                      {issue.order_id ? issue.order_id : 'No order'}
                    </td>
                    <td><span className={'badge badge-' + (issue.status === 'resolved' ? 'active' : issue.status === 'in_progress' ? 'pending' : 'inactive')}>{issue.status.replace('_', ' ')}</span></td>
                    <td className="text-muted text-sm">{issue.created_at}</td>
                    <td><button className="btn-icon-only" onClick={() => openIssue(issue)}><i className="fas fa-eye" /></button></td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <h3>{selected.title}</h3>
              <button className="modal-close" onClick={() => setSelected(null)}><i className="fas fa-times" /></button>
            </div>
            <div className="modal-body">
              <div className="grid-2" style={{ marginBottom: 20 }}>
                <div>
                  <div className="text-muted text-sm" style={{ textTransform: 'uppercase', fontWeight: 600 }}>Reporter</div>
                  <div className="fw-600 mt-4">{selected.reported_name}</div>
                  <div className="text-muted text-sm">{selected.reported_by}</div>
                </div>
                <div>
                  <div className="text-muted text-sm" style={{ textTransform: 'uppercase', fontWeight: 600 }}>Related Records</div>
                  <div className="fw-600 mt-4">{selected.product_name || 'No product selected'}</div>
                  <div className="text-muted text-sm">{selected.order_id || 'No order selected'}</div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <div className="form-control" style={{ minHeight: 120, whiteSpace: 'pre-wrap' }}>{selected.description}</div>
              </div>
              {selected.image_url && (
                <div className="form-group">
                  <label className="form-label">Attached Image</label>
                  <img src={selected.image_url} alt={selected.title} style={{ maxWidth: '100%', borderRadius: 12, border: '1px solid var(--border)' }} />
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', background: 'var(--surface2)', borderRadius: 8 }}>
                <span className="fw-600" style={{ fontSize: 13 }}>Update Status:</span>
                <select className="filter-select" value={nextStatus} onChange={handleStatusChange}>
                  {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}
                </select>
                <button className="btn btn-primary btn-sm" onClick={applyStatus}><i className="fas fa-check" /> Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
