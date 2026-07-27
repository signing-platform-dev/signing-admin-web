import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  CheckCircle2,
  Clock3,
  Eye,
  Loader2,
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
import type { SigningJobListItem } from "../types/adminTypes";
import {
  formatDateTime,
  formatStatusText,
  getStatusBadgeClass,
  normalizeSearchText,
} from "../utils/formDisplay";

type JobStatusFilter = "all" | "Pending" | "InProgress" | "Completed" | "Failed";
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
  const [error, setError] = useState("");

  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<JobStatusFilter>("all");
  const [sortMode, setSortMode] = useState<JobSortMode>("newest");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  async function loadJobs(showRefreshing = false) {
    try {
      setError("");

      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const data = (await getSigningJobs()) as SigningJobListItem[];
      setJobs(data);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Could not load signing jobs.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadJobs();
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
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-600 shadow-xl shadow-slate-200">
          <Loader2 className="animate-spin" size={20} />
          Loading signing jobs...
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Workflow queue"
        title="Signing Jobs"
        description="Create, monitor, and review signing requests from the backend workflow queue."
        action={
          <Link
            to="/signing-jobs/create"
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-slate-300 transition hover:-translate-y-0.5 hover:bg-slate-800"
          >
            <Plus size={16} />
            Create Signing Job
          </Link>
        }
      />

      {error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <SummaryCard
          label="Total Jobs"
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

      <div className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-blue-600" />
          <h3 className="font-black text-slate-950">Filter jobs</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-bold text-slate-600">
              Search Jobs
            </label>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
              <Search size={18} className="text-slate-400" />

              <input
                className="w-full border-0 bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:shadow-none"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by job ID, form ID, customer, status..."
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-600">
              Status
            </label>

            <select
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
            <label className="mb-2 block text-sm font-bold text-slate-600">
              Sort
            </label>

            <select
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
          <p className="text-sm text-slate-500">
            Showing{" "}
            <span className="font-bold text-slate-900">
              {filteredJobs.length}
            </span>{" "}
            of <span className="font-bold text-slate-900">{jobs.length}</span>{" "}
            signing jobs.
          </p>

          <div className="flex flex-col gap-3 md:flex-row">
            <button
              onClick={clearFilters}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Clear filters
            </button>

            <button
              onClick={() => loadJobs(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        {filteredJobs.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-slate-100 text-slate-500">
              <Workflow size={24} />
            </div>

            <h3 className="mt-4 text-lg font-black text-slate-950">
              No signing jobs found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No jobs matched your current search and filter settings.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Job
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
                          className="font-black text-slate-950 hover:text-blue-600"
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
                          <Eye size={16} />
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