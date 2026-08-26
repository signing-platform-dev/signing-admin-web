export type UserRole = "Admin" | "Reviewer" | "Auditor" | "FieldOfficer";

export type Permission =
  | "dashboard.view"
  | "forms.view"
  | "forms.manage"
  | "submissions.view"
  | "signingJobs.view"
  | "signingJobs.manage"
  | "devices.view"
  | "devices.manage"
  | "signingAgents.view"
  | "signingAgents.manage"
  | "users.manage"
  | "audit.view"
  | "settings.view"
  | "settings.manage";

export type AuthUser = {
  username: string;
  displayName: string;
  role: UserRole;
  token: string;
  tenantSlug: string;
  tenantName: string;
};
