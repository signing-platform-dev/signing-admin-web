import { useEffect, useMemo, useState } from "react";
import {
  Download,
  Filter,
  History,
  Loader2,
  Search,
  ShieldCheck,
} from "lucide-react";
import { getAuditLogs } from "../api/apiClient";
import PageHeader from "../components/ui/PageHeader";
import PaginationControls from "../components/ui/PaginationControls";
import type { AuditLogListItem } from "../types/adminTypes";
import { exportRowsToCsv } from "../utils/exportCsv";
import { formatDateTime, normalizeSearchText } from "../utils/formDisplay";

function AuditSummaryCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-black text-slate-950">{value}</p>
    </div>
  );
}

export default function AuditTrailPage() {
  const [logs, setLogs] = useState<AuditLogListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchText, setSearchText] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    getAuditLogs()
      .then((data) => setLogs(data as AuditLogListItem[]))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, entityFilter, pageSize]);

  const entityOptions = useMemo(() => {
    const values = new Set<string>();

    for (const log of logs) {
      values.add(log.entityType);
    }

    return Array.from(values).sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const search = normalizeSearchText(searchText);

    return logs.filter((log) => {
      const searchableText = normalizeSearchText(
        `${log.actorUsername} ${log.actorRole} ${log.action} ${log.entityType} ${log.entityId} ${log.description}`
      );

      const matchesSearch = searchableText.includes(search);
      const matchesEntity =
        entityFilter === "all" || log.entityType === entityFilter;

      return matchesSearch && matchesEntity;
    });
  }, [logs, searchText, entityFilter]);

  const pagedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredLogs.slice(startIndex, startIndex + pageSize);
  }, [filteredLogs, currentPage, pageSize]);

  const uniqueActors = useMemo(() => {
    return new Set(logs.map((log) => log.actorUsername)).size;
  }, [logs]);

  function handleExportCsv() {
    const rows = filteredLogs.map((log) => ({
      Time: log.createdAtUtc,
      ActorUsername: log.actorUsername,
      ActorRole: log.actorRole,
      Action: log.action,
      EntityType: log.entityType,
      EntityId: log.entityId,
      Description: log.description,
    }));

    exportRowsToCsv("audit-trail.csv", rows);
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-600 shadow-xl shadow-slate-200">
          <Loader2 className="animate-spin" size={20} />
          Loading audit trail...
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Security and compliance"
        title="Audit Trail"
        description="Review important admin actions, system events, security-sensitive changes, and operational history."
        action={
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-slate-300 transition hover:-translate-y-0.5 hover:bg-slate-800"
          >
            <Download size={16} />
            Export CSV
          </button>
        }
      />

      {error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <AuditSummaryCard label="Total Events" value={logs.length} />
        <AuditSummaryCard label="Visible Results" value={filteredLogs.length} />
        <AuditSummaryCard label="Unique Actors" value={uniqueActors} />
      </div>

      <div className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={18} className="text-blue-600" />
          <h3 className="font-black text-slate-950">Filter audit logs</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-bold text-slate-600">
              Search Audit Logs
            </label>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
              <Search size={18} className="text-slate-400" />

              <input
                className="w-full border-0 bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:shadow-none"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search actor, action, entity, or description..."
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-600">
              Entity Type
            </label>

            <select
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700"
              value={entityFilter}
              onChange={(event) => setEntityFilter(event.target.value)}
            >
              <option value="all">All entities</option>

              {entityOptions.map((entityType) => (
                <option key={entityType} value={entityType}>
                  {entityType}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        {filteredLogs.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-slate-100 text-slate-500">
              <History size={24} />
            </div>

            <h3 className="mt-4 text-lg font-black text-slate-950">
              No audit logs found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No audit records matched the current filters.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Time
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Actor
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Action
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Entity
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Description
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {pagedLogs.map((log) => (
                    <tr
                      key={log.auditLogId}
                      className="border-t border-slate-200 transition hover:bg-slate-50"
                    >
                      <td className="p-4 text-sm text-slate-500">
                        {formatDateTime(log.createdAtUtc)}
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                            <ShieldCheck size={18} />
                          </div>

                          <div>
                            <p className="font-bold text-slate-950">
                              {log.actorUsername}
                            </p>
                            <p className="text-xs text-slate-500">
                              {log.actorRole}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                          {log.action}
                        </span>
                      </td>

                      <td className="p-4">
                        <p className="font-semibold text-slate-900">
                          {log.entityType}
                        </p>
                        <p className="mt-1 max-w-[260px] truncate text-xs text-slate-500">
                          {log.entityId}
                        </p>
                      </td>

                      <td className="p-4 text-sm leading-6 text-slate-600">
                        {log.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationControls
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredLogs.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>
    </div>
  );
}