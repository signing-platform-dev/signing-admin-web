import type { UserRole } from "./authTypes";

export function isValidRole(value: string): value is UserRole {
  return (
    value === "Admin" ||
    value === "Reviewer" ||
    value === "Auditor" ||
    value === "FieldOfficer"
  );
}