import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileText,
  Send,
  TimerReset,
  TrendingUp,
  Workflow,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "../components/ui/PageHeader";
import WorkspaceState from "../components/ui/WorkspaceState";
import { getDashboardSummary } from "../api/apiClient";
import type { AdminDashboardSummary } from "../types/adminTypes";
import {
  formatDateTime,
  formatStatusText,
  getStatusBadgeClass,
} from "../utils/formDisplay";

type StatCardProps = {
  label: string;
  value: number;
  helper: string;
  icon: ReactNode;
  tone: "blue" | "emerald" | "amber" | "red" | "slate";
};

const toneMap = {
  blue: "bg-blue-50 text-blue-700 ring-blue-100",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  red: "bg-red-50 text-red-700 ring-red-100",
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
};

function StatCard({ label, value, helper, icon, tone }: StatCardProps) {
  return (
    <div className="group overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl transition hover:-translate-y-0.5 hover:shadow-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-500">{label}</p>
          <p className="mt-3 text-4xl font-black tracking-tight text-slate-950">
            {value.toLocaleString()}
          </p>
        </div>

        <div
          className={[
            "flex h-12 w-12 items-center justify-center rounded-2xl ring-1",
            toneMap[tone],
          ].join(" ")}
        >
          {icon}
        </div>
      </div>

      <p className="mt-4 text-sm leading-6 text-slate-500">{helper}</p>
    </div>
  );
}

function Panel({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
      <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 p-5">
        <div>
          <h3 className="text-lg font-black tracking-tight text-slate-950">
            {title}
          </h3>

          {description && (
            <p className="mt-1 text-sm leading-6 text-slate-500">
              {description}
            </p>
          )}
        </div>

        {action}
      </div>

      <div className="p-5">{children}</div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
      {text}
    </div>
  );
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getDashboardSummary()
      .then((data) => setSummary(data as AdminDashboardSummary))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const jobStatusData = useMemo(() => {
    if (!summary) return [];

    return [
      {
        name: "Pending",
        value: summary.pendingSigningJobs,
      },
      {
        name: "In Progress",
        value: summary.inProgressSigningJobs,
      },
      {
        name: "Completed",
        value: summary.completedSigningJobs,
      },
      {
        name: "Failed",
        value: summary.failedSigningJobs,
      },
    ];
  }, [summary]);

  const activityData = useMemo(() => {
    if (!summary) return [];

    return [
      {
        name: "Forms",
        value: summary.totalForms,
      },
      {
        name: "Submissions",
        value: summary.totalSubmissions,
      },
      {
        name: "Jobs",
        value: summary.totalSigningJobs,
      },
      {
        name: "Completed",
        value: summary.completedSigningJobs,
      },
    ];
  }, [summary]);

  const trendData = useMemo(() => {
    if (!summary) return [];

    return [
      {
        name: "Forms",
        activity: summary.totalForms,
      },
      {
        name: "Submissions",
        activity: summary.totalSubmissions,
      },
      {
        name: "Jobs",
        activity: summary.totalSigningJobs,
      },
      {
        name: "Completed",
        activity: summary.completedSigningJobs,
      },
    ];
  }, [summary]);

  if (loading) {
    return (
      <WorkspaceState
        kind="loading"
        title="Loading overview"
        message="Retrieving the latest forms, records, and signing-request activity."
      />
    );
  }

  if (error) {
    return (
      <WorkspaceState
        kind="error"
        title="Overview could not be loaded"
        message={error}
      />
    );
  }

  if (!summary) {
    return (
      <WorkspaceState
        kind="empty"
        title="No overview data"
        message="The tenant workspace did not return any overview information."
      />
    );
  }

  const pieColors = ["#2563eb", "#f59e0b", "#10b981", "#ef4444"];

  return (
    <div>
      <PageHeader
        eyebrow="Tenant operations"
        title="Overview"
        description="Review current forms, records, signing requests, and recent activity for this tenant."
        action={
          <Link
            to="/signing-jobs/create"
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-slate-300 transition hover:-translate-y-0.5 hover:bg-slate-800"
          >
            Create Signing Job
            <ArrowRight size={16} />
          </Link>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Forms"
          value={summary.totalForms}
          helper="Active and available form definitions."
          icon={<FileText size={22} />}
          tone="blue"
        />

        <StatCard
          label="Submissions"
          value={summary.totalSubmissions}
          helper="Completed form records captured by the platform."
          icon={<ClipboardList size={22} />}
          tone="emerald"
        />

        <StatCard
          label="Signing Jobs"
          value={summary.totalSigningJobs}
          helper="Total signing requests created in the workflow."
          icon={<Workflow size={22} />}
          tone="slate"
        />

        <StatCard
          label="Pending Jobs"
          value={summary.pendingSigningJobs}
          helper="Jobs waiting to be opened by a signer."
          icon={<TimerReset size={22} />}
          tone="amber"
        />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="In Progress"
          value={summary.inProgressSigningJobs}
          helper="Jobs currently being handled."
          icon={<Send size={22} />}
          tone="blue"
        />

        <StatCard
          label="Completed"
          value={summary.completedSigningJobs}
          helper="Successfully completed signing jobs."
          icon={<CheckCircle2 size={22} />}
          tone="emerald"
        />

        <StatCard
          label="Failed"
          value={summary.failedSigningJobs}
          helper="Jobs requiring attention or correction."
          icon={<AlertTriangle size={22} />}
          tone="red"
        />

        <div className="overflow-hidden rounded-[1.75rem] bg-slate-950 p-6 text-white shadow-2xl shadow-slate-300">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-blue-200">
              <TrendingUp size={22} />
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-300">
                Next Action
              </p>
              <p className="text-xl font-black">Review pending jobs</p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-6 text-slate-400">
            Keep the signing queue clean by reviewing pending and failed jobs.
          </p>

          <Link
            to="/signing-jobs"
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-slate-200"
          >
            Open Jobs
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel
          title="Job Status Mix"
          description="Distribution of the signing workflow queue."
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={jobStatusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={4}
                >
                  {jobStatusData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={pieColors[index % pieColors.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          title="Workflow Volume"
          description="Current form, record, request, and completion totals."
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#2563eb" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          title="Activity Comparison"
          description="A comparison of the current workflow totals."
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="activity"
                  stroke="#2563eb"
                  strokeWidth={3}
                  fill="url(#activityFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel
          title="Recent Submissions"
          description="Latest completed form submissions."
          action={
            <Link
              to="/submissions"
              className="text-sm font-bold text-blue-600 hover:text-blue-700"
            >
              View all
            </Link>
          }
        >
          {summary.recentSubmissions.length === 0 ? (
            <EmptyState text="No recent submissions." />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Form
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Version
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Submitted
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {summary.recentSubmissions.map((submission) => (
                    <tr
                      key={submission.submissionId}
                      className="border-t border-slate-200 transition hover:bg-slate-50"
                    >
                      <td className="p-4">
                        <Link
                          to={`/submissions/${submission.submissionId}`}
                          className="font-bold text-slate-900 hover:text-blue-600"
                        >
                          {submission.formId}
                        </Link>

                        <p className="mt-1 text-xs text-slate-500">
                          {submission.submissionId}
                        </p>
                      </td>

                      <td className="p-4 text-sm font-semibold text-slate-700">
                        v{submission.formVersion}
                      </td>

                      <td className="p-4 text-sm text-slate-500">
                        {formatDateTime(submission.submittedAtUtc)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          title="Recent Signing Jobs"
          description="Latest workflow activity."
          action={
            <Link
              to="/signing-jobs"
              className="text-sm font-bold text-blue-600 hover:text-blue-700"
            >
              View all
            </Link>
          }
        >
          {summary.recentSigningJobs.length === 0 ? (
            <EmptyState text="No recent signing jobs." />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Job
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Status
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Updated
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {summary.recentSigningJobs.map((job) => (
                    <tr
                      key={job.jobId}
                      className="border-t border-slate-200 transition hover:bg-slate-50"
                    >
                      <td className="p-4">
                        <Link
                          to={`/signing-jobs/${job.jobId}`}
                          className="font-bold text-slate-900 hover:text-blue-600"
                        >
                          {job.title}
                        </Link>

                        <p className="mt-1 text-xs text-slate-500">
                          {job.customerName ?? job.formId}
                        </p>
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
                        {formatDateTime(job.updatedAtUtc)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}