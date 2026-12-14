import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { authService } from "@/services/authService";
import { CanonicalRole, getDefaultRouteForRole, hasRole } from "@/lib/rbac";

interface ProtectedRouteProps {
  allowedRoles?: readonly CanonicalRole[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const isAuthenticated = authService.isAuthenticated();
  const currentRole = authService.getCurrentRole();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasRole(currentRole, allowedRoles)) {
    const fallbackRoute = getDefaultRouteForRole(currentRole);
    return <Navigate to={fallbackRoute} replace />;
  }

  return <Outlet />;
}
