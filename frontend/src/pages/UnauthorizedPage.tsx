import React from 'react';
import { useHistory } from 'react-router-dom';

export default function UnauthorizedPage() {
  const history = useHistory();
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16, background: 'var(--bg)' }}>
      <i className="fas fa-lock" style={{ fontSize: 56, color: 'var(--danger)', opacity: .6 }} />
      <h1 style={{ fontSize: 24, fontWeight: 700 }}>Access Denied</h1>
      <p style={{ color: 'var(--text-muted)' }}>You don't have permission to view this page.</p>
      <button className="btn btn-primary" onClick={() => history.push('/login')}>
        <i className="fas fa-sign-in-alt" /> Go to Login
      </button>
    </div>
  );
}
