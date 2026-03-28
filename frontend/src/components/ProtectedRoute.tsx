import React from 'react';
import { Redirect, Route, RouteProps } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';

interface ProtectedRouteProps extends RouteProps {
  allowedRoles: Role[];
  component: React.ComponentType<any>;
}

export default function ProtectedRoute({ allowedRoles, component: Component, ...rest }: ProtectedRouteProps) {
  const { isAuthenticated, hasAccess } = useAuth();
  return (
    <Route
      {...rest}
      render={function (props) {
        if (!isAuthenticated) return <Redirect to="/login" />;
        if (!hasAccess(allowedRoles)) return <Redirect to="/unauthorized" />;
        return <Component {...props} />;
      }}
    />
  );
}
