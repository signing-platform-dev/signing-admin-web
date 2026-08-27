import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  CheckCircle2,
  Download,
  Key,
  Plus,
  RefreshCw,
  Search,
  ServerCog,
  SlidersHorizontal,
  Wifi,
  WifiOff,
  X,
  XCircle,
} from "lucide-react";
import {
  createSigningAgent,
  getSigningAgents,
  rotateSigningAgentKey,
  updateSigningAgent,
} from "../api/apiClient";
import { useAuth } from "../auth/AuthContext";
import PageHeader from "../components/ui/PageHeader";
import PaginationControls from "../components/ui/PaginationControls";
import WorkspaceState from "../components/ui/WorkspaceState";
import type {
  RegisterSigningAgentRequest,
  SigningAgentListItem,
} from "../types/adminTypes";
import { exportRowsToCsv } from "../utils/exportCsv";
import { formatDateTime, normalizeSearchText } from "../utils/formDisplay";

const RECENTLY_SEEN_THRESHOLD_MINUTES = 5;

function isRecentlySeen(lastSeenAtUtc?: string | null): boolean {
  if (!lastSeenAtUtc) return false;

  const lastSeen = new Date(lastSeenAtUtc).getTime();
  if (!Number.isFinite(lastSeen)) return false;

  const minutesAgo = (Date.now() - lastSeen) / 60000;
  return minutesAgo >= 0 && minutesAgo <= RECENTLY_SEEN_THRESHOLD_MINUTES;
}

function SummaryCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  tone: "emerald" | "red" | "slate";
}) {
  const toneClass = {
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
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

export default function SigningAgentsPage() {
  const { hasPermission } = useAuth();
  const canManageAgents = hasPermission("signingAgents.manage");

  const [agents, setAgents] = useState<SigningAgentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [searchText, setSearchText] = useState("");

  const [agentName, setAgentName] = useState("");
  const [apiKey, setApiKey] = useState("");

  const [rotateTargetId, setRotateTargetId] = useState<string | null>(null);
  const [rotateNewKey, setRotateNewKey] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  async function loadAgents(showRefreshing = false) {
    try {
      if (showRefreshing) {
        setRefreshing(true);
        setActionError("");
      } else {
        setLoading(true);
        setLoadError("");
      }

      const data = (await getSigningAgents()) as SigningAgentListItem[];
      setAgents(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load signing desks.";

      if (showRefreshing) {
        setActionError(message);
      } else {
        setLoadError(message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function refreshAfterSuccessfulAction(successMessage: string) {
    setActionMessage(successMessage);

    try {
      setRefreshing(true);
      const data = (await getSigningAgents()) as SigningAgentListItem[];
      setAgents(data);
    } catch (err) {
      const refreshMessage =
        err instanceof Error ? err.message : "Failed to refresh signing desks.";

      setActionError(
        `The change succeeded, but the latest signing-desk list could not be refreshed: ${refreshMessage} Use Refresh before making another management change.`
      );
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void loadAgents();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, pageSize]);

  const stats = useMemo(() => {
    return {
      total: agents.length,
      recentlySeen: agents.filter(
        (agent) => agent.isActive && isRecentlySeen(agent.lastSeenAtUtc)
      ).length,
      inactive: agents.filter((agent) => !agent.isActive).length,
    };
  }, [agents]);

  const filteredAgents = useMemo(() => {
    const search = normalizeSearchText(searchText);

    return agents.filter((agent) =>
      normalizeSearchText(agent.agentName).includes(search)
    );
  }, [agents, searchText]);

  const pagedAgents = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAgents.slice(startIndex, startIndex + pageSize);
  }, [filteredAgents, currentPage, pageSize]);

  const rotateTarget = useMemo(
    () => agents.find((agent) => agent.agentId === rotateTargetId) ?? null,
    [agents, rotateTargetId]
  );

  function handleExportCsv() {
    const rows = filteredAgents.map((agent) => ({
      AgentName: agent.agentName,
      IsActive: agent.isActive,
      LastSeenAtUtc: agent.lastSeenAtUtc ?? "",
      RecentlySeenWithinFiveMinutes:
        agent.isActive && isRecentlySeen(agent.lastSeenAtUtc),
      CreatedAtUtc: agent.createdAtUtc,
    }));

    exportRowsToCsv("signing-agents.csv", rows);
  }

  async function handleCreateAgent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canManageAgents) {
      setActionError("Your role can view signing desks but cannot register them.");
      return;
    }

    setActionError("");
    setActionMessage("");

    if (!agentName.trim()) {
      setActionError("Agent name is required.");
      return;
    }

    if (!apiKey.trim()) {
      setActionError("API key is required.");
      return;
    }

    const request: RegisterSigningAgentRequest = {
      agentName: agentName.trim(),
      apiKey: apiKey.trim(),
    };

    try {
      setActionBusy(true);
      await createSigningAgent(request);

      const registeredName = request.agentName;
      setAgentName("");
      setApiKey("");
      setShowCreateForm(false);

      await refreshAfterSuccessfulAction(
        `Signing desk '${registeredName}' was registered successfully.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to register signing desk."
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleStatusChange(
    agent: SigningAgentListItem,
    isActive: boolean
  ) {
    if (!canManageAgents) {
      setActionError("Your role can view signing desks but cannot change them.");
      return;
    }

    try {
      setActionBusy(true);
      setActionError("");
      setActionMessage("");

      await updateSigningAgent(agent.agentId, {
        agentName: agent.agentName,
        isActive,
      });

      await refreshAfterSuccessfulAction(
        `Signing desk '${agent.agentName}' was ${isActive ? "activated" : "deactivated"} successfully.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update signing desk."
      );
    } finally {
      setActionBusy(false);
    }
  }

  function openRotateKey(agent: SigningAgentListItem) {
    if (!canManageAgents) {
      setActionError("Your role can view signing desks but cannot rotate keys.");
      return;
    }

    setActionError("");
    setActionMessage("");
    setRotateTargetId(agent.agentId);
    setRotateNewKey("");
  }

  function closeRotateKey() {
    setRotateTargetId(null);
    setRotateNewKey("");
  }

  async function handleRotateKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canManageAgents) {
      setActionError("Your role can view signing desks but cannot rotate keys.");
      return;
    }

    if (!rotateTargetId || !rotateNewKey.trim()) {
      setActionError("A new API key is required.");
      return;
    }

    const targetName = rotateTarget?.agentName ?? "the signing desk";

    try {
      setActionBusy(true);
      setActionError("");
      setActionMessage("");

      await rotateSigningAgentKey(rotateTargetId, rotateNewKey.trim());
      closeRotateKey();

      await refreshAfterSuccessfulAction(
        `API key rotation succeeded for '${targetName}'. Update that Windows agent with the new key. Do not repeat the rotation just because the list refresh fails.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to rotate API key."
      );
    } finally {
      setActionBusy(false);
    }
  }

  if (loading) {
    return (
      <WorkspaceState
        kind="loading"
        title="Loading signing desks"
        message="Retrieving the registered Windows signing agents and their recorded check-in times."
      />
    );
  }

  if (loadError) {
    return (
      <WorkspaceState
        kind="error"
        title="Could not load signing desks"
        message={loadError}
        action={
          <button
            type="button"
            onClick={() => void loadAgents()}
            className="rounded-2xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            Try again
          </button>
        }
      />
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Branch signing agents"
        title="Signing Desks"
        description="Registered Windows signing agents and their latest recorded check-ins. A recent check-in means the desk was seen within five minutes; it is not a live connection test."
        action={
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredAgents.length === 0}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={16} aria-hidden="true" />
              Export CSV
            </button>

            {canManageAgents && (
              <button
                type="button"
                onClick={() => setShowCreateForm(!showCreateForm)}
                disabled={actionBusy || refreshing}
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-slate-300 transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                aria-expanded={showCreateForm}
              >
                {showCreateForm ? (
                  <X size={16} aria-hidden="true" />
                ) : (
                  <Plus size={16} aria-hidden="true" />
                )}
                {showCreateForm ? "Close" : "Register Desk"}
              </button>
            )}
          </div>
        }
      />

      {actionError && (
        <div
          className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
          role="alert"
        >
          {actionError}
        </div>
      )}

      {actionMessage && (
        <div
          className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800"
          role="status"
          aria-live="polite"
        >
          {actionMessage}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <SummaryCard
          label="Registered Desks"
          value={stats.total}
          icon={<ServerCog size={20} />}
          tone="slate"
        />

        <SummaryCard
          label="Recently Seen ≤5m"
          value={stats.recentlySeen}
          icon={<Wifi size={20} />}
          tone="emerald"
        />

        <SummaryCard
          label="Deactivated"
          value={stats.inactive}
          icon={<WifiOff size={20} />}
          tone="red"
        />
      </div>

      {showCreateForm && canManageAgents && (
        <form
          onSubmit={handleCreateAgent}
          className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl"
        >
          <h2 className="mb-5 text-lg font-black text-slate-950">
            Register New Signing Desk
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="signing-desk-name"
                className="mb-2 block text-sm font-bold text-slate-600"
              >
                Desk / Agent Name
              </label>

              <input
                id="signing-desk-name"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium"
                value={agentName}
                onChange={(event) => setAgentName(event.target.value)}
                placeholder="Reception-PC-01"
                disabled={actionBusy}
              />
            </div>

            <div>
              <label
                htmlFor="signing-desk-api-key"
                className="mb-2 block text-sm font-bold text-slate-600"
              >
                Agent API Key
              </label>

              <input
                id="signing-desk-api-key"
                type="password"
                autoComplete="off"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder="Secret to configure on the Windows agent"
                disabled={actionBusy}
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={actionBusy || refreshing}
              className="rounded-2xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {actionBusy ? "Registering..." : "Register Desk"}
            </button>
          </div>
        </form>
      )}

      {rotateTarget && canManageAgents && (
        <form
          onSubmit={handleRotateKey}
          className="mb-6 rounded-[1.75rem] border border-amber-200 bg-amber-50 p-6 shadow-xl shadow-amber-100/70"
        >
          <h2 className="text-lg font-black text-slate-950">Rotate API Key</h2>
          <p className="mt-1 text-sm text-slate-600">
            Set a new API key for <span className="font-bold">{rotateTarget.agentName}</span>.
            The Windows agent must be updated with the same new secret.
          </p>

          <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-end">
            <div className="flex-1">
              <label
                htmlFor="rotate-signing-desk-key"
                className="mb-2 block text-sm font-bold text-slate-600"
              >
                New API Key
              </label>

              <input
                id="rotate-signing-desk-key"
                type="password"
                autoComplete="off"
                className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-sm font-medium"
                value={rotateNewKey}
                onChange={(event) => setRotateNewKey(event.target.value)}
                placeholder="Enter the new secret"
                disabled={actionBusy}
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={actionBusy || refreshing}
                className="rounded-2xl bg-amber-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-amber-200 transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionBusy ? "Rotating..." : "Rotate Key"}
              </button>

              <button
                type="button"
                onClick={closeRotateKey}
                disabled={actionBusy}
                className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      <section className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-blue-600" aria-hidden="true" />
          <h2 className="font-black text-slate-950">Filter signing desks</h2>
        </div>

        <label
          htmlFor="signing-desks-search"
          className="mb-2 block text-sm font-bold text-slate-600"
        >
          Search desks
        </label>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
          <Search size={18} className="text-slate-400" aria-hidden="true" />

          <input
            id="signing-desks-search"
            className="w-full border-0 bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:shadow-none"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search desk or agent name..."
          />
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => void loadAgents(true)}
            disabled={refreshing || actionBusy}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-700 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={
                refreshing ? "animate-spin motion-reduce:animate-none" : ""
              }
              aria-hidden="true"
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </section>

      <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        {filteredAgents.length === 0 ? (
          <div className="p-6">
            <WorkspaceState
              kind="empty"
              title={agents.length === 0 ? "No signing desks registered" : "No signing desks match"}
              message={
                agents.length === 0
                  ? canManageAgents
                    ? "Register a Windows signing agent when a signing desk is ready to be configured."
                    : "No Windows signing agents are registered for this tenant."
                  : "No signing desks match the current search text."
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Desk
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Last Seen
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Check-in State
                    </th>
                    <th className="p-4 text-right text-xs font-black uppercase tracking-wide text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {pagedAgents.map((agent) => {
                    const recentlySeen = isRecentlySeen(agent.lastSeenAtUtc);

                    return (
                      <tr
                        key={agent.agentId}
                        className="border-t border-slate-200 transition hover:bg-slate-50"
                      >
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"
                              aria-hidden="true"
                            >
                              <ServerCog size={18} />
                            </div>

                            <div>
                              <p className="font-black text-slate-950">
                                {agent.agentName}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                Windows signing agent
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="p-4 text-sm text-slate-500">
                          {agent.lastSeenAtUtc
                            ? formatDateTime(agent.lastSeenAtUtc)
                            : "Never"}
                        </td>

                        <td className="p-4">
                          {!agent.isActive ? (
                            <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-600">
                              Deactivated
                            </span>
                          ) : recentlySeen ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                              <Wifi size={12} aria-hidden="true" />
                              Recently Seen
                            </span>
                          ) : agent.lastSeenAtUtc ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                              <WifiOff size={12} aria-hidden="true" />
                              Not Recently Seen
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
                              Never checked in
                            </span>
                          )}
                        </td>

                        <td className="p-4">
                          <div className="flex flex-wrap justify-end gap-2">
                            {canManageAgents && (
                              <button
                                type="button"
                                onClick={() => openRotateKey(agent)}
                                disabled={actionBusy || refreshing}
                                className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-700 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Key size={14} aria-hidden="true" />
                                Rotate Key
                              </button>
                            )}

                            {canManageAgents &&
                              (agent.isActive ? (
                                <button
                                  type="button"
                                  onClick={() => void handleStatusChange(agent, false)}
                                  disabled={actionBusy || refreshing}
                                  className="inline-flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <XCircle size={14} aria-hidden="true" />
                                  Deactivate
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void handleStatusChange(agent, true)}
                                  disabled={actionBusy || refreshing}
                                  className="inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <CheckCircle2 size={14} aria-hidden="true" />
                                  Activate
                                </button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <PaginationControls
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredAgents.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>
    </div>
  );
}
