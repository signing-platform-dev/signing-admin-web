import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Download,
  KeyRound,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  UserRoundCog,
  UserX,
  X,
} from "lucide-react";
import {
  createAdminUser,
  getAdminUsers,
  resetAdminUserPassword,
  setAdminUserActiveStatus,
} from "../api/apiClient";
import PageHeader from "../components/ui/PageHeader";
import PaginationControls from "../components/ui/PaginationControls";
import type { AdminPortalUser } from "../types/adminTypes";
import { exportRowsToCsv } from "../utils/exportCsv";
import { formatDateTime, normalizeSearchText } from "../utils/formDisplay";

type RoleInput = "Admin" | "Reviewer" | "Auditor" | "FieldOfficer";

function SummaryCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  tone: "blue" | "emerald" | "red" | "slate";
}) {
  const toneClass = {
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    red: "bg-red-50 text-red-700 ring-red-100",
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
  }[tone];

  return (
    <div className="rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-black text-slate-950">{value}</p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ${toneClass}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState<AdminPortalUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");

  const [searchText, setSearchText] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<RoleInput>("Reviewer");
  const [password, setPassword] = useState("");

  const [resetUser, setResetUser] = useState<AdminPortalUser | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  async function loadUsers() {
    try {
      setLoading(true);
      setError("");

      const data = (await getAdminUsers()) as AdminPortalUser[];
      setUsers(data);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to load users.");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, pageSize]);

  const stats = useMemo(() => {
    return {
      total: users.length,
      active: users.filter((user) => user.isActive).length,
      inactive: users.filter((user) => !user.isActive).length,
      admins: users.filter((user) => user.role === "Admin").length,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const search = normalizeSearchText(searchText);

    return users.filter((user) => {
      const searchableText = normalizeSearchText(
        `${user.username} ${user.displayName} ${user.role}`
      );

      return searchableText.includes(search);
    });
  }, [users, searchText]);

  const pagedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredUsers.slice(startIndex, startIndex + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  function handleExportCsv() {
    const rows = filteredUsers.map((user) => ({
      Username: user.username,
      DisplayName: user.displayName,
      Role: user.role,
      IsActive: user.isActive,
      CreatedAtUtc: user.createdAtUtc,
      UpdatedAtUtc: user.updatedAtUtc,
    }));

    exportRowsToCsv("admin-users.csv", rows);
  }

  async function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setActionError("");
    setMessage("");

    if (!username.trim()) {
      setActionError("Username is required.");
      return;
    }

    if (!displayName.trim()) {
      setActionError("Display name is required.");
      return;
    }

    if (!password.trim()) {
      setActionError("Password is required.");
      return;
    }

    if (password.length < 6) {
      setActionError("Password must be at least 6 characters.");
      return;
    }

    const request = {
      username: username.trim(),
      displayName: displayName.trim(),
      role,
      password,
      isActive: true,
    };

    try {
      await createAdminUser(request);

      setUsername("");
      setDisplayName("");
      setRole("Reviewer");
      setPassword("");
      setShowCreateForm(false);

      setMessage("User created successfully.");

      await loadUsers();
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to create user.");
      }
    }
  }

  async function handleStatusChange(user: AdminPortalUser, isActive: boolean) {
    try {
      setActionError("");
      setMessage("");

      await setAdminUserActiveStatus(user.userId, isActive);

      setMessage(
        isActive
          ? `User '${user.username}' activated successfully.`
          : `User '${user.username}' deactivated successfully.`
      );

      await loadUsers();
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to update user status.");
      }
    }
  }

  function openResetPassword(user: AdminPortalUser) {
    setActionError("");
    setMessage("");
    setResetUser(user);
    setNewPassword("");
  }

  function closeResetPassword() {
    setResetUser(null);
    setNewPassword("");
    setResettingPassword(false);
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!resetUser) {
      return;
    }

    setActionError("");
    setMessage("");

    if (!newPassword.trim()) {
      setActionError("New password is required.");
      return;
    }

    if (newPassword.length < 6) {
      setActionError("New password must be at least 6 characters.");
      return;
    }

    try {
      setResettingPassword(true);

      await resetAdminUserPassword(resetUser.userId, newPassword);

      setMessage(`Password reset successfully for '${resetUser.username}'.`);

      closeResetPassword();
      await loadUsers();
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to reset password.");
      }
    } finally {
      setResettingPassword(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-600 shadow-xl shadow-slate-200">
          <Loader2 className="animate-spin" size={20} />
          Loading users...
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Access control"
        title="User Management"
        description="Manage admin portal accounts, roles, activation status, and password recovery."
        action={
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Download size={16} />
              Export CSV
            </button>

            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-slate-300 transition hover:-translate-y-0.5 hover:bg-slate-800"
            >
              {showCreateForm ? <X size={16} /> : <Plus size={16} />}
              {showCreateForm ? "Close" : "Create User"}
            </button>
          </div>
        }
      />

      {(error || actionError) && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error || actionError}
        </div>
      )}

      {message && (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
          {message}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
        <SummaryCard
          label="Total Users"
          value={stats.total}
          icon={<UserRoundCog size={20} />}
          tone="slate"
        />

        <SummaryCard
          label="Active"
          value={stats.active}
          icon={<UserCheck size={20} />}
          tone="emerald"
        />

        <SummaryCard
          label="Inactive"
          value={stats.inactive}
          icon={<UserX size={20} />}
          tone="red"
        />

        <SummaryCard
          label="Admins"
          value={stats.admins}
          icon={<ShieldCheck size={20} />}
          tone="blue"
        />
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleCreateUser}
          className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl"
        >
          <h3 className="mb-5 text-lg font-black text-slate-950">
            Create New User
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-600">
                Username
              </label>

              <input
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="auditor"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-600">
                Display Name
              </label>

              <input
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Audit User"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-600">
                Role
              </label>

              <select
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700"
                value={role}
                onChange={(event) => setRole(event.target.value as RoleInput)}
              >
                <option value="Admin">Admin</option>
                <option value="Reviewer">Reviewer</option>
                <option value="Auditor">Auditor</option>
                <option value="FieldOfficer">Field Officer</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-600">
                Password
              </label>

              <input
                type="password"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Minimum 6 characters"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:bg-blue-700"
            >
              Create User
            </button>
          </div>
        </form>
      )}

      {resetUser && (
        <form
          onSubmit={handleResetPassword}
          className="mb-6 rounded-[1.75rem] border border-blue-200 bg-blue-50 p-6 shadow-xl shadow-blue-100/70"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h3 className="text-lg font-black text-slate-950">
                Reset Password
              </h3>

              <p className="mt-1 text-sm text-slate-600">
                Reset password for{" "}
                <span className="font-bold">{resetUser.username}</span>.
              </p>
            </div>

            <button
              type="button"
              onClick={closeResetPassword}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm"
            >
              Close
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto]">
            <input
              type="password"
              className="w-full rounded-2xl border border-blue-200 bg-white p-3 text-sm font-medium"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Enter new password"
            />

            <button
              type="submit"
              disabled={resettingPassword}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-50"
            >
              {resettingPassword ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  Resetting...
                </>
              ) : (
                <>
                  <KeyRound size={16} />
                  Reset Password
                </>
              )}
            </button>
          </div>
        </form>
      )}

      <div className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-blue-600" />
          <h3 className="font-black text-slate-950">Filter users</h3>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
          <Search size={18} className="text-slate-400" />

          <input
            className="w-full border-0 bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:shadow-none"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search username, display name, or role..."
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        {filteredUsers.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-slate-100 text-slate-500">
              <UserRoundCog size={24} />
            </div>

            <h3 className="mt-4 text-lg font-black text-slate-950">
              No users found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No users matched your current search.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      User
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Role
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Status
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Updated
                    </th>
                    <th className="p-4 text-right text-xs font-black uppercase tracking-wide text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {pagedUsers.map((user) => (
                    <tr
                      key={user.userId}
                      className="border-t border-slate-200 transition hover:bg-slate-50"
                    >
                      <td className="p-4">
                        <p className="font-black text-slate-950">
                          {user.displayName}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {user.username}
                        </p>
                      </td>

                      <td className="p-4">
                        <span className="rounded-xl bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                          {user.role}
                        </span>
                      </td>

                      <td className="p-4">
                        {user.isActive ? (
                          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                            Active
                          </span>
                        ) : (
                          <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
                            Inactive
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-sm text-slate-500">
                        {formatDateTime(user.updatedAtUtc)}
                      </td>

                      <td className="p-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openResetPassword(user)}
                            className="inline-flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-bold text-blue-700 transition hover:bg-blue-100"
                          >
                            <KeyRound size={16} />
                            Reset
                          </button>

                          {user.isActive ? (
                            <button
                              onClick={() => handleStatusChange(user, false)}
                              className="inline-flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100"
                            >
                              <UserX size={16} />
                              Deactivate
                            </button>
                          ) : (
                            <button
                              onClick={() => handleStatusChange(user, true)}
                              className="inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100"
                            >
                              <UserCheck size={16} />
                              Activate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationControls
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredUsers.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>
    </div>
  );
}