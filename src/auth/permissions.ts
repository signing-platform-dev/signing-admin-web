import type { Permission, UserRole } from "./authTypes";

export const rolePermissions: Record<UserRole, Permission[]> = {
  Admin: [
    "dashboard.view",
    "forms.view",
    "forms.manage",
    "submissions.view",
    "signingJobs.view",
    "signingJobs.manage",
    "devices.view",
    "devices.manage",
    "signingAgents.view",
    "signingAgents.manage",
    "users.manage",
    "audit.view",
    "settings.view",
    "settings.manage",
  ],

  Reviewer: [
    "dashboard.view",
    "forms.view",
    "submissions.view",
    "signingJobs.view",
    "devices.view",
    "signingAgents.view",
  ],

  Auditor: [
    "dashboard.view",
    "forms.view",
    "submissions.view",
    "signingJobs.view",
    "devices.view",
    "signingAgents.view",
    "audit.view",
  ],

  FieldOfficer: [],
};

export function roleHasPermission(
  role: UserRole,
  permission: Permission
): boolean {
  return rolePermissions[role].includes(permission);
}

export function canAccessAdminPortal(role: UserRole): boolean {
  return role !== "FieldOfficer";
}
