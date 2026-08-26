import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  CheckCircle2,
  Clock3,
  Eye,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  TimerReset,
  Workflow,
  XCircle,
} from "lucide-react";
import { getSigningJobs } from "../api/apiClient";
import PageHeader from "../components/ui/PageHeader";
import PaginationControls from "../components/ui/PaginationControls";
import WorkspaceState from "../components/ui/WorkspaceState";
import type { SigningJobListItem } from "../types/adminTypes";
import {
  formatDateTime,
  formatStatusText,
  getStatusBadgeClass,
  normalizeSearchText,
} from "../utils/formDisplay";

type JobStatusFilter =
  | "all"
  | "Pending"
  | "InProgress"
  | "Completed"
  | "Failed";
type JobSortMode = "newest" | "oldest" | "status";

function getDateValue(dateText: string): number {
  const date = new Date(dateText);

  if (Number.isNaN(date.getTime())) {
    return 0;
  }

  return date.getTime();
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
  tone: "blue" | "amber" | "emerald" | "red" | "slate";
}) {
  const toneClass = {
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    amber: "bg-amber-50 text-amber-700 ring-amber-100",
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

export default function SigningJobsPage() {
  const [jobs, setJobs] = useState<SigningJobListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [refreshError, setRefreshError] = useState("");

  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<JobStatusFilter>("all");
  const [sortMode, setSortMode] = useState<JobSortMode>("newest");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  async function loadJobs(showRefreshing = false) {
    try {
      if (showRefreshing) {
        setRefreshing(true);
        setRefreshError("");
      } else {
        setLoading(true);
        setLoadError("");
      }

      const data = (await getSigningJobs()) as SigningJobListItem[];
      setJobs(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not load signing requests.";

      if (showRefreshing) {
        setRefreshError(message);
      } else {
        setLoadError(message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, statusFilter, sortMode, pageSize]);

  const stats = useMemo(() => {
    return {
      total: jobs.length,
      pending: jobs.filter((job) => job.status === "Pending").length,
      inProgress: jobs.filter((job) => job.status === "InProgress").length,
      completed: jobs.filter((job) => job.status === "Completed").length,
      failed: jobs.filter((job) => job.status === "Failed").length,
    };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const search = normalizeSearchText(searchText);

    const result = [...jobs].filter((job) => {
      const searchableText = normalizeSearchText(
        `${job.jobId} ${job.externalReference ?? ""} ${job.formId} ${
          job.title
        } ${job.customerName ?? ""} ${job.status}`
      );

      const matchesSearch = searchableText.includes(search);
      const matchesStatus =
        statusFilter === "all" || job.status === statusFilter;

      return matchesSearch && matchesStatus;
    });

    result.sort((a, b) => {
      if (sortMode === "newest") {
        return getDateValue(b.createdAtUtc) - getDateValue(a.createdAtUtc);
      }

      if (sortMode === "oldest") {
        return getDateValue(a.createdAtUtc) - getDateValue(b.createdAtUtc);
      }

      if (sortMode === "status") {
        return String(a.status).localeCompare(String(b.status));
      }

      return 0;
    });

    return result;
  }, [jobs, searchText, statusFilter, sortMode]);

  const pagedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredJobs.slice(startIndex, startIndex + pageSize);
  }, [filteredJobs, currentPage, pageSize]);

  function clearFilters() {
    setSearchText("");
    setStatusFilter("all");
    setSortMode("newest");
    setCurrentPage(1);
  }

  if (loading) {
    return (
      <WorkspaceState
        kind="loading"
        title="Loading signing requests"
        message="Retrieving the signing requests returned by the current backend workflow queue."
      />
    );
  }

  if (loadError) {
    return (
      <WorkspaceState
        kind="error"
        title="Could not load signing requests"
        message={loadError}
        action={
          <button
            type="button"
            onClick={() => void loadJobs()}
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
        eyebrow="Workflow queue"
        title="Signing Requests"
        description="Review signing requests returned by the current backend workflow queue."
        action={
          <Link
            to="/signing-jobs/create"
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-slate-300 transition hover:-translate-y-0.5 hover:bg-slate-800"
          >
            <Plus size={16} aria-hidden="true" />
            Create Signing Request
          </Link>
        }
      />

      {refreshError && (
        <div
          className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
          role="alert"
        >
          The existing list remains visible, but the latest refresh failed: {refreshError}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <SummaryCard
          label="Loaded Requests"
          value={stats.total}
          icon={<Workflow size={20} />}
          tone="slate"
        />

        <SummaryCard
          label="Pending"
          value={stats.pending}
          icon={<TimerReset size={20} />}
          tone="amber"
        />

        <SummaryCard
          label="In Progress"
          value={stats.inProgress}
          icon={<Clock3 size={20} />}
          tone="blue"
        />

        <SummaryCard
          label="Completed"
          value={stats.completed}
          icon={<CheckCircle2 size={20} />}
          tone="emerald"
        />

        <SummaryCard
          label="Failed"
          value={stats.failed}
          icon={<XCircle size={20} />}
          tone="red"
        />
      </div>

      <section className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-blue-600" aria-hidden="true" />
          <h2 className="font-black text-slate-950">Filter signing requests</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <label
              htmlFor="signing-requests-search"
              className="mb-2 block text-sm font-bold text-slate-600"
            >
              Search Requests
            </label>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
              <Search size={18} className="text-slate-400" aria-hidden="true" />

              <input
                id="signing-requests-search"
                className="w-full border-0 bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:shadow-none"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by request ID, form ID, customer, status..."
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="signing-requests-status"
              className="mb-2 block text-sm font-bold text-slate-600"
            >
              Status
            </label>

            <select
              id="signing-requests-status"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as JobStatusFilter)
              }
            >
              <option value="all">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="InProgress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Failed">Failed</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="signing-requests-sort"
              className="mb-2 block text-sm font-bold text-slate-600"
            >
              Sort
            </label>

            <select
              id="signing-requests-sort"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700"
              value={sortMode}
              onChange={(event) =>
                setSortMode(event.target.value as JobSortMode)
              }
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="status">Status A-Z</option>
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-slate-500" role="status">
            Showing{" "}
            <span className="font-bold text-slate-900">
              {filteredJobs.length}
            </span>{" "}
            of <span className="font-bold text-slate-900">{jobs.length}</span>{" "}
            loaded signing requests.
          </p>

          <div className="flex flex-col gap-3 md:flex-row">
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Clear filters
            </button>

            <button
              type="button"
              onClick={() => void loadJobs(true)}
              disabled={refreshing}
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
        </div>
      </section>

      <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        {filteredJobs.length === 0 ? (
          <div className="p-6">
            <WorkspaceState
              kind="empty"
              title={jobs.length === 0 ? "No signing requests found" : "No signing requests match"}
              message={
                jobs.length === 0
                  ? "No signing requests are currently returned for this tenant."
                  : "No signing requests match the current search and status filters."
              }
              action={
                jobs.length === 0 ? (
                  <Link
                    to="/signing-jobs/create"
                    className="inline-flex rounded-2xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
                  >
                    Create Signing Request
                  </Link>
                ) : undefined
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
                      Request
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Customer
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Form
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Status
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Created
                    </th>
                    <th className="p-4 text-right text-xs font-black uppercase tracking-wide text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {pagedJobs.map((job) => (
                    <tr
                      key={job.jobId}
                      className="border-t border-slate-200 transition hover:bg-slate-50"
                    >
                      <td className="p-4">
                        <Link
                          to={`/signing-jobs/${job.jobId}`}
                          className="font-black text-slate-950 hover:text-blue-700"
                        >
                          {job.title}
                        </Link>

                        <p className="mt-1 text-xs text-slate-500">
                          {job.externalReference ?? job.jobId}
                        </p>
                      </td>

                      <td className="p-4 text-sm font-semibold text-slate-700">
                        {job.customerName ?? "—"}
                      </td>

                      <td className="p-4">
                        <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                          {job.formId}
                        </span>
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusBadgeClass(
                            job.status
                          )}`}
                        >
                          {formatStatusText(job.status)}
                        </span>
                      </td>

                      <td className="p-4 text-sm text-slate-500">
                        {formatDateTime(job.createdAtUtc)}
                      </td>

                      <td className="p-4 text-right">
                        <Link
                          to={`/signing-jobs/${job.jobId}`}
                          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
                        >
                          <Eye size={16} aria-hidden="true" />
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationControls
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredJobs.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>
    </div>
  );
}
