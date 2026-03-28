import React from 'react';
import { BrowserRouter, Switch, Route, Redirect } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProductsPage from './pages/ProductsPage';
import InventoryPage from './pages/InventoryPage';
import OrdersPage from './pages/OrdersPage';
import CustomersPage from './pages/CustomersPage';
import ReportsPage from './pages/ReportsPage';
import ShopPage from './pages/ShopPage';
import ReportIssuePage from './pages/ReportIssuePage';
import IssuesPage from './pages/IssuesPage';
import UnauthorizedPage from './pages/UnauthorizedPage';

import { User } from './types';

function getHomeRoute(user: User | null): string {
  if (!user) return '/login';
  if (user.role === 'customer') return '/shop';
  if (user.role === 'support') return '/issues';
  return '/dashboard';
}

function AppRoutes(): React.ReactElement {
  const { user } = useAuth();
  return (
    <Switch>
      <Route exact path="/login" component={LoginPage} />
      <Route exact path="/unauthorized" component={UnauthorizedPage} />

      <ProtectedRoute exact path="/dashboard" component={DashboardPage}
        allowedRoles={['admin', 'inventory_manager', 'sales_manager']} />

      <ProtectedRoute exact path="/products" component={ProductsPage}
        allowedRoles={['admin', 'inventory_manager', 'sales_manager']} />

      <ProtectedRoute exact path="/inventory" component={InventoryPage}
        allowedRoles={['admin', 'inventory_manager']} />

      <ProtectedRoute exact path="/orders" component={OrdersPage}
        allowedRoles={['admin', 'sales_manager', 'support', 'customer']} />

      <ProtectedRoute exact path="/customers" component={CustomersPage}
        allowedRoles={['admin', 'sales_manager', 'support']} />

      <ProtectedRoute exact path="/reports" component={ReportsPage}
        allowedRoles={['admin', 'sales_manager']} />

      <ProtectedRoute exact path="/shop" component={ShopPage}
        allowedRoles={['customer']} />

      <ProtectedRoute exact path="/report-issue" component={ReportIssuePage}
        allowedRoles={['customer']} />

      <ProtectedRoute exact path="/issues" component={IssuesPage}
        allowedRoles={['admin', 'support']} />

      <Route exact path="/">
        <Redirect to={getHomeRoute(user)} />
      </Route>

      <Route>
        <Redirect to={getHomeRoute(user)} />
      </Route>
    </Switch>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <DataProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </DataProvider>
    </BrowserRouter>
  );
}
