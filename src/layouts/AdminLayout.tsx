import { useEffect, useMemo, useState, type ReactNode } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import {
  ClipboardList,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  ServerCog,
  UsersRound,
  Workflow,
  X,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";

type AdminPermission =
  | "dashboard.view"
  | "forms.view"
  | "submissions.view"
  | "signingJobs.view"
  | "signingAgents.view"
  | "users.manage"
  | "audit.view"
  | "settings.view";

type NavItem = {
  label: string;
  to: string;
  icon: ReactNode;
  permission?: AdminPermission;
};
type AuthUserView = {
  username?: string;
  displayName?: string;
  role?: string;
  tenantName?: string;
  tenantSlug?: string;
};

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    to: "/",
    icon: <LayoutDashboard size={18} />,
    permission: "dashboard.view",
  },
  {
    label: "Forms",
    to: "/forms",
    icon: <FileText size={18} />,
    permission: "forms.view",
  },
  {
    label: "Submissions",
    to: "/submissions",
    icon: <ClipboardList size={18} />,
    permission: "submissions.view",
  },
  {
    label: "Signing Jobs",
    to: "/signing-jobs",
    icon: <Workflow size={18} />,
    permission: "signingJobs.view",
  },
  {
    label: "Signing Agents",
    to: "/signing-agents",
    icon: <ServerCog size={18} />,
    permission: "signingAgents.view",
  },
  {
    label: "Users",
    to: "/users",
    icon: <UsersRound size={18} />,
    permission: "users.manage",
  },
  {
    label: "Audit Trail",
    to: "/audit-trail",
    icon: <History size={18} />,
    permission: "audit.view",
  },
  {
    label: "Settings",
    to: "/settings",
    icon: <Settings size={18} />,
    permission: "settings.view",
  },
];

function getPageTitle(pathname: string) {
  if (pathname === "/") return "Dashboard";
  if (pathname.startsWith("/forms")) return "Forms";
  if (pathname.startsWith("/submissions")) return "Submissions";
  if (pathname.startsWith("/signing-jobs")) return "Signing Jobs";
  if (pathname.startsWith("/signing-agents")) return "Signing Agents";
  if (pathname.startsWith("/users")) return "User Management";
  if (pathname.startsWith("/audit-trail")) return "Audit Trail";
  if (pathname.startsWith("/settings")) return "System Settings";

  return "Admin Portal";
}

export default function AdminLayout() {
  const { user, logout, hasPermission } = useAuth();
  const location = useLocation();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    const savedTheme = window.localStorage.getItem("signing-admin-theme");

    if (savedTheme === "dark") {
      return true;
    }

    if (savedTheme === "light") {
      return false;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const authUser = user as AuthUserView | null;

  const displayName =
    authUser?.displayName || authUser?.username || "Admin User";

  const username = authUser?.username || "admin";
  const role = authUser?.role || "Admin";
  const tenantName = authUser?.tenantName?.trim() || "Signing Platform";
  const tenantSlug = authUser?.tenantSlug?.trim();

  const visibleNavItems = useMemo(() => {
    return navItems.filter((item) => {
      if (!item.permission) {
        return true;
      }

      return hasPermission(item.permission);
    });
  }, [hasPermission]);

  useEffect(() => {
    const root = document.documentElement;

    if (isDarkMode) {
      root.classList.add("dark");
      window.localStorage.setItem("signing-admin-theme", "dark");
    } else {
      root.classList.remove("dark");
      window.localStorage.setItem("signing-admin-theme", "light");
    }
  }, [isDarkMode]);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.title = `${getPageTitle(location.pathname)} · ${tenantName}`;
  }, [location.pathname, tenantName]);

  function renderNav() {
    return (
      <nav className="space-y-1.5">
        {visibleNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              [
                "group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition",
                isActive
                  ? "bg-white text-slate-950 shadow-lg shadow-black/20"
                  : "text-slate-400 hover:bg-white/10 hover:text-white",
              ].join(" ")
            }
          >
            <span className="text-current">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 transition-colors duration-300">
      {mobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 flex w-80 flex-col border-r border-white/10 bg-slate-950 text-white shadow-2xl transition-transform duration-300",
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        ].join(" ")}
      >
        <div className="flex h-20 items-center justify-between px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-3xl bg-white text-xl font-black text-slate-950 shadow-xl">
              {tenantName.slice(0, 1).toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="truncate text-lg font-black tracking-tight">{tenantName}</p>
              <p className="truncate text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
                {tenantSlug || "Admin workspace"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="rounded-2xl p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mx-6 mb-6 rounded-3xl border border-white/10 bg-white/5 p-4">
          <div className="mb-3 flex items-center gap-2 text-blue-200">
            <Sparkles size={17} />
            <p className="text-xs font-black uppercase tracking-[0.18em]">
              Live Workspace
            </p>
          </div>

          <p className="text-sm leading-6 text-slate-400">
            Forms, signatures, jobs, users, and audit activity for {tenantName}.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-6">{renderNav()}</div>

        <div className="border-t border-white/10 p-5">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500 text-sm font-black text-white">
                {displayName.slice(0, 1).toUpperCase()}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-white">{displayName}</p>
                <p className="truncate text-xs text-slate-400">{username}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="rounded-full bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-200">
                {role}
              </span>

              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut size={15} />
                Logout
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className="lg:pl-80">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur-xl transition-colors duration-300">
          <div className="flex h-20 items-center justify-between gap-4 px-4 md:px-8">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-700 shadow-sm lg:hidden"
              >
                <Menu size={20} />
              </button>

              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-blue-600">
                  {tenantName}
                </p>
                <h1 className="text-xl font-black tracking-tight text-slate-950 md:text-2xl">
                  {getPageTitle(location.pathname)}
                </h1>
              </div>
            </div>

            <div className="hidden min-w-[280px] max-w-md flex-1 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 md:flex">
              <Search size={18} className="text-slate-400" />
              <input
                className="w-full border-0 bg-transparent py-3 text-sm text-slate-700 placeholder:text-slate-400 focus:shadow-none"
                placeholder="Search workspace..."
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsDarkMode((current) => !current)}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50"
                title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              >
                {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
                <span className="hidden sm:inline">
                  {isDarkMode ? "Light" : "Dark"}
                </span>
              </button>

              <div className="hidden items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm md:flex">
                <ShieldCheck size={17} className="text-emerald-600" />
                {role}
              </div>

              <button
                type="button"
                onClick={logout}
                className="hidden rounded-2xl bg-slate-950 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-slate-300 transition hover:-translate-y-0.5 hover:bg-slate-800 md:inline-flex"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 md:px-8 md:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
