import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { loginToBackend } from "../api/apiClient";
import type { AuthUser, Permission } from "./authTypes";
import { isValidRole } from "./demoUsers";
import { canAccessAdminPortal, roleHasPermission } from "./permissions";

type AuthContextValue = {
  user: AuthUser | null;
  login: (username: string, password: string, tenantSlug: string) => Promise<void>;
  logout: () => void;
  hasPermission: (permission: Permission) => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = "signing-admin-user";

function readStoredUser(): AuthUser | null {
  const storedValue = localStorage.getItem(STORAGE_KEY);
  if (!storedValue) return null;
  try {
    const parsed = JSON.parse(storedValue) as AuthUser;
    if (
      typeof parsed.username !== "string" ||
      typeof parsed.displayName !== "string" ||
      typeof parsed.role !== "string" ||
      typeof parsed.token !== "string" ||
      !isValidRole(parsed.role)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUser(readStoredUser());
  }, []);

  async function login(username: string, password: string, tenantSlug: string) {
    const data = await loginToBackend(username, password, tenantSlug);

    if (!isValidRole(data.role)) {
      throw new Error("Invalid role returned from server.");
    }
    if (!canAccessAdminPortal(data.role)) {
      throw new Error("This user role is not allowed to access the admin portal.");
    }

    const authenticatedUser: AuthUser = {
      username: data.username,
      displayName: data.displayName,
      role: data.role,
      token: data.token,
      tenantSlug: data.tenantSlug,
      tenantName: data.tenantName,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(authenticatedUser));
    setUser(authenticatedUser);
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }

  function hasPermission(permission: Permission): boolean {
    if (!user) return false;
    return roleHasPermission(user.role, permission);
  }

  const value = useMemo<AuthContextValue>(
    () => ({ user, login, logout, hasPermission }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return value;
}
