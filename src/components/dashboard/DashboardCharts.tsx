import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AdminDashboardSummary } from "../../types/adminTypes";

type DashboardChartsProps = {
  summary: AdminDashboardSummary;
};

export default function DashboardCharts({ summary }: DashboardChartsProps) {
  const signingJobData = [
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

  return (
    <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-slate-900">
          Signing Job Status
        </h3>
        <p className="text-sm text-slate-500">
          Visual overview of current signing job statuses.
        </p>
      </div>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={signingJobData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}