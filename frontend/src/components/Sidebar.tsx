import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard',  label: 'Dashboard',  icon: 'fa-chart-pie',      roles: ['admin', 'inventory_manager', 'sales_manager'] },
  { path: '/products',   label: 'Products',   icon: 'fa-box',            roles: ['admin', 'inventory_manager', 'sales_manager'] },
  { path: '/inventory',  label: 'Inventory',  icon: 'fa-warehouse',      roles: ['admin', 'inventory_manager'] },
  { path: '/orders',     label: 'Orders',     icon: 'fa-shopping-cart',  roles: ['admin', 'sales_manager', 'support'] },
  { path: '/customers',  label: 'Customers',  icon: 'fa-users',          roles: ['admin', 'sales_manager', 'support'] },
  { path: '/reports',    label: 'Reports',    icon: 'fa-chart-bar',      roles: ['admin', 'sales_manager'] },
  { path: '/issues',     label: 'Issues',     icon: 'fa-life-ring',      roles: ['admin', 'support'] },
  { path: '/orders',     label: 'My Orders',  icon: 'fa-bag-shopping',   roles: ['customer'] },
  { path: '/shop',       label: 'Shop',       icon: 'fa-store',          roles: ['customer'] },
  { path: '/report-issue', label: 'Report Issue', icon: 'fa-flag',       roles: ['customer'] },
];

const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrator',
  inventory_manager: 'Inventory Manager',
  sales_manager: 'Sales Manager',
  support: 'Support',
  customer: 'Customer',
};

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { user } = useAuth();

  const visibleItems = NAV_ITEMS.filter(item => user && item.roles.includes(user.role));

  return (
    <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}>
      <div className="sidebar-brand">
        <i className="fas fa-store" />
        <span className="sidebar-brand-text">ShopFlow</span>
      </div>

      <nav className="sidebar-nav">
        <span className="nav-section-label">Menu</span>
        {visibleItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className="nav-link"
            activeClassName="active"
          >
            <i className={`fas ${item.icon}`} />
            <span className="nav-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-user">
        <div className="user-avatar">{user?.avatar}</div>
        <div className="user-details">
          <div className="user-name">{user?.name}</div>
          <div className="user-role">{user ? ROLE_LABELS[user.role] : ''}</div>
        </div>
      </div>
    </aside>
  );
}
