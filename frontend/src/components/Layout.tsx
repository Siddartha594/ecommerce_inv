import React, { useState } from 'react';
import { useHistory } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAuth } from '../context/AuthContext';

export default function Layout({ title, children, actions = null }: { title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const { logout } = useAuth();
  const history = useHistory();

  async function handleLogout() {
    await logout();
    history.push('/login');
  }

  return (
    <div className="app-layout">
      <Sidebar collapsed={collapsed} onToggle={function () { setCollapsed(function (c) { return !c; }); }} />
      <div className={'main-content' + (collapsed ? ' expanded' : '')}>
        <header className="topbar">
          <div className="topbar-left">
            <button className="toggle-btn" onClick={function () { setCollapsed(function (c) { return !c; }); }}>
              <i className="fas fa-bars" />
            </button>
            <h1 className="topbar-title">{title}</h1>
          </div>
          <div className="topbar-right">
            {actions}
            <button className="topbar-logout-btn" onClick={handleLogout} title="Logout">
              <i className="fas fa-sign-out-alt" />
              <span>Logout</span>
            </button>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </div>
    </div>
  );
}
