import React, { useEffect } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

function prettyAction(action: string): string {
  return action.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function SessionsPage() {
  const { user } = useAuth();
  const { sessions, fetchSessions } = useData();

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  return (
    <Layout title={user?.role === 'customer' ? 'My Activity' : 'Activity Log'}>
      <div className="card">
        <div className="card-header">
          <h2>{user?.role === 'customer' ? 'Your tracked activity' : 'Tracked activity across logins'}</h2>
        </div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Session</th>
                <th>Status</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state"><i className="fas fa-history" /><p>No activity logged yet</p></div>
                  </td>
                </tr>
              ) : sessions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="fw-600">{item.user_name}</div>
                    <div className="text-muted text-sm">{item.user_email}</div>
                  </td>
                  <td>{prettyAction(item.action)}</td>
                  <td className="text-muted text-sm">{item.entity_type || '-'} {item.entity_id ? '• ' + item.entity_id : ''}</td>
                  <td className="text-muted text-sm">{item.session_id.slice(0, 10)}...</td>
                  <td>
                    <span className={'badge ' + (item.is_active ? 'badge-ok' : 'badge-cancelled')}>
                      {item.is_active ? 'Active' : 'Closed'}
                    </span>
                  </td>
                  <td className="text-muted text-sm">{new Date(item.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
