import type { ReactNode } from "react";
import WorkspaceState from "../components/ui/WorkspaceState";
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
      <WorkspaceState
        kind="permissionDenied"
        title="Access denied"
        message="Your role does not have permission to open this page."
      />
    );
  }

  return children;
}
