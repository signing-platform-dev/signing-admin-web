import type { ReactNode } from "react";
import type { Permission } from "./authTypes";
import { useAuth } from "./AuthContext";

export default function RequirePermission({
  permission,
  children,
}: {
  permission: Permission;
  children: ReactNode;
}) {
  const { hasPermission } = useAuth();

  if (!hasPermission(permission)) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
        <h2 className="text-lg font-bold">Access denied</h2>
        <p className="mt-1 text-sm">
          Your role does not have permission to open this page.
        </p>
      </div>
    );
  }

  return children;
}