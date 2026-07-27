import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  CheckCircle2,
  Download,
  Key,
  Loader2,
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
import type {
  RegisterSigningAgentRequest,
  SigningAgentListItem,
} from "../types/adminTypes";
import { exportRowsToCsv } from "../utils/exportCsv";
import { formatDateTime, normalizeSearchText } from "../utils/formDisplay";

// An agent counts as "Online" if it has checked in (heartbeat or poll)
// within this window. Its poll interval is expected to be much shorter than
// this, so a few missed polls in a row is what actually flips this to
// offline, not one slightly slow request.
const ONLINE_THRESHOLD_MINUTES = 5;

function isOnline(lastSeenAtUtc?: string | null): boolean {
  if (!lastSeenAtUtc) return false;
  const lastSeen = new Date(lastSeenAtUtc).getTime();
  const minutesAgo = (Date.now() - lastSeen) / 60000;
  return minutesAgo <= ONLINE_THRESHOLD_MINUTES;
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

export default function SigningAgentsPage() {
  const { hasPermission } = useAuth();
  const canManageAgents = hasPermission("signingAgents.manage");

  const [agents, setAgents] = useState<SigningAgentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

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
      setError("");

      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const data = (await getSigningAgents()) as SigningAgentListItem[];
      setAgents(data);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to load signing agents.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAgents();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, pageSize]);

  const stats = useMemo(() => {
    return {
      total: agents.length,
      online: agents.filter((a) => isOnline(a.lastSeenAtUtc)).length,
      inactive: agents.filter((a) => !a.isActive).length,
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

  function handleExportCsv() {
    const rows = filteredAgents.map((agent) => ({
      AgentName: agent.agentName,
      IsActive: agent.isActive,
      LastSeenAtUtc: agent.lastSeenAtUtc ?? "",
      CreatedAtUtc: agent.createdAtUtc,
    }));

    exportRowsToCsv("signing-agents.csv", rows);
  }

  async function handleCreateAgent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setActionError("");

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
      await createSigningAgent(request);

      setAgentName("");
      setApiKey("");
      setShowCreateForm(false);

      await loadAgents(true);
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to register signing agent.");
      }
    }
  }

  async function handleStatusChange(agent: SigningAgentListItem, isActive: boolean) {
    try {
      setActionError("");
      await updateSigningAgent(agent.agentId, {
        agentName: agent.agentName,
        isActive,
      });
      await loadAgents(true);
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to update agent status.");
      }
    }
  }

  async function handleRotateKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!rotateTargetId || !rotateNewKey.trim()) {
      setActionError("A new API key is required.");
      return;
    }

    try {
      setActionError("");
      await rotateSigningAgentKey(rotateTargetId, rotateNewKey.trim());
      setRotateTargetId(null);
      setRotateNewKey("");
      await loadAgents(true);
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to rotate API key.");
      }
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-600 shadow-xl shadow-slate-200">
          <Loader2 className="animate-spin" size={20} />
          Loading signing agents...
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Branch signing agents"
        title="Signing Agents"
        description="Windows machines at each branch that poll the cloud for pending signing jobs. Nothing here connects inbound — agents check in over normal outbound HTTPS."
        action={
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Download size={16} />
              Export CSV
            </button>

            {canManageAgents && (
              <button
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-slate-300 transition hover:-translate-y-0.5 hover:bg-slate-800"
              >
                {showCreateForm ? <X size={16} /> : <Plus size={16} />}
                {showCreateForm ? "Close" : "Register Agent"}
              </button>
            )}
          </div>
        }
      />

      {(error || actionError) && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error || actionError}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <SummaryCard
          label="Total Agents"
          value={stats.total}
          icon={<ServerCog size={20} />}
          tone="slate"
        />

        <SummaryCard
          label="Online"
          value={stats.online}
          icon={<Wifi size={20} />}
          tone="emerald"
        />

        <SummaryCard
          label="Inactive"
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
          <h3 className="mb-5 text-lg font-black text-slate-950">
            Register New Signing Agent
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-600">
                Agent Name
              </label>

              <input
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium"
                value={agentName}
                onChange={(event) => setAgentName(event.target.value)}
                placeholder="Reception-PC-01"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-600">
                Agent API Key
              </label>

              <input
                type="password"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder="Shared secret to set in the agent's config on that machine"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:bg-blue-700"
            >
              Register Agent
            </button>
          </div>
        </form>
      )}

      {rotateTargetId && canManageAgents && (
        <form
          onSubmit={handleRotateKey}
          className="mb-6 rounded-[1.75rem] border border-amber-200 bg-amber-50/70 p-6 shadow-xl shadow-amber-100/70"
        >
          <h3 className="mb-4 text-lg font-black text-slate-950">
            Rotate API Key
          </h3>

          <div className="flex flex-col gap-4 md:flex-row md:items-end">
            <div className="flex-1">
              <label className="mb-2 block text-sm font-bold text-slate-600">
                New API Key
              </label>

              <input
                type="password"
                className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-sm font-medium"
                value={rotateNewKey}
                onChange={(event) => setRotateNewKey(event.target.value)}
                placeholder="Paste the new secret you'll set on the agent's machine"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="rounded-2xl bg-amber-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-amber-200 transition hover:bg-amber-700"
              >
                Rotate Key
              </button>

              <button
                type="button"
                onClick={() => {
                  setRotateTargetId(null);
                  setRotateNewKey("");
                }}
                className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-blue-600" />
          <h3 className="font-black text-slate-950">Filter agents</h3>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
          <Search size={18} className="text-slate-400" />

          <input
            className="w-full border-0 bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:shadow-none"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search agent name..."
          />
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={() => loadAgents(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        {filteredAgents.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-slate-100 text-slate-500">
              <ServerCog size={24} />
            </div>

            <h3 className="mt-4 text-lg font-black text-slate-950">
              No signing agents found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Register a Windows machine's agent to start dispatching signing jobs to it.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Agent
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Last Seen
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Status
                    </th>
                    <th className="p-4 text-right text-xs font-black uppercase tracking-wide text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {pagedAgents.map((agent) => {
                    const online = isOnline(agent.lastSeenAtUtc);

                    return (
                      <tr
                        key={agent.agentId}
                        className="border-t border-slate-200 transition hover:bg-slate-50"
                      >
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                              <ServerCog size={18} />
                            </div>

                            <div>
                              <p className="font-black text-slate-950">
                                {agent.agentName}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                Windows Agent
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
                          ) : online ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                              <Wifi size={12} />
                              Online
                            </span>
                          ) : agent.lastSeenAtUtc ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
                              <WifiOff size={12} />
                              Offline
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
                                onClick={() => setRotateTargetId(agent.agentId)}
                                className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-700 transition hover:bg-amber-100"
                              >
                                <Key size={14} />
                                Rotate Key
                              </button>
                            )}

                            {canManageAgents &&
                              (agent.isActive ? (
                                <button
                                  onClick={() => handleStatusChange(agent, false)}
                                  className="inline-flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100"
                                >
                                  <XCircle size={14} />
                                  Deactivate
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleStatusChange(agent, true)}
                                  className="inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100"
                                >
                                  <CheckCircle2 size={14} />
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
