import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "./AuthContext";
import { canAccessAdminPortal } from "./permissions";

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!canAccessAdminPortal(user.role)) {
    logout();
    return <Navigate to="/login" replace />;
  }

  return children;
}