import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  CalendarDays,
  ClipboardList,
  Download,
  Eye,
  FileText,
  Loader2,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { getSubmissions } from "../api/apiClient";
import PageHeader from "../components/ui/PageHeader";
import PaginationControls from "../components/ui/PaginationControls";
import type { SubmissionListItem } from "../types/adminTypes";
import { exportRowsToCsv } from "../utils/exportCsv";
import { formatDateTime, normalizeSearchText } from "../utils/formDisplay";

type SubmissionSortMode =
  | "submitted-desc"
  | "submitted-asc"
  | "formId-asc"
  | "version-desc"
  | "version-asc";

function SummaryCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-black text-slate-950">{value}</p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-100">
          {icon}
        </div>
      </div>
    </div>
  );
}

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<SubmissionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchText, setSearchText] = useState("");
  const [selectedFormId, setSelectedFormId] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortMode, setSortMode] =
    useState<SubmissionSortMode>("submitted-desc");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    getSubmissions()
      .then((data) => setSubmissions(data as SubmissionListItem[]))
      .catch((err) => {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Failed to load submissions.");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, selectedFormId, fromDate, toDate, sortMode, pageSize]);

  const formIdOptions = useMemo(() => {
    const formIds = new Set<string>();

    for (const submission of submissions) {
      formIds.add(submission.formId);
    }

    return Array.from(formIds).sort();
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    const search = normalizeSearchText(searchText);

    const result = submissions.filter((submission) => {
      const searchableText = normalizeSearchText(
        `${submission.submissionId} ${submission.formId} ${submission.formVersion}`
      );

      const matchesSearch = searchableText.includes(search);

      const matchesForm =
        selectedFormId === "all" || submission.formId === selectedFormId;

      const submittedDate = new Date(submission.submittedAtUtc);

      const matchesFromDate =
        !fromDate || submittedDate >= new Date(`${fromDate}T00:00:00`);

      const matchesToDate =
        !toDate || submittedDate <= new Date(`${toDate}T23:59:59`);

      return matchesSearch && matchesForm && matchesFromDate && matchesToDate;
    });

    result.sort((a, b) => {
      if (sortMode === "submitted-desc") {
        return (
          new Date(b.submittedAtUtc).getTime() -
          new Date(a.submittedAtUtc).getTime()
        );
      }

      if (sortMode === "submitted-asc") {
        return (
          new Date(a.submittedAtUtc).getTime() -
          new Date(b.submittedAtUtc).getTime()
        );
      }

      if (sortMode === "formId-asc") {
        return a.formId.localeCompare(b.formId);
      }

      if (sortMode === "version-desc") {
        return b.formVersion - a.formVersion;
      }

      if (sortMode === "version-asc") {
        return a.formVersion - b.formVersion;
      }

      return 0;
    });

    return result;
  }, [submissions, searchText, selectedFormId, fromDate, toDate, sortMode]);

  const pagedSubmissions = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredSubmissions.slice(startIndex, startIndex + pageSize);
  }, [filteredSubmissions, currentPage, pageSize]);

  function handleExportCsv() {
    const rows = filteredSubmissions.map((submission) => ({
      SubmissionId: submission.submissionId,
      FormId: submission.formId,
      FormVersion: submission.formVersion,
      SubmittedAtUtc: submission.submittedAtUtc,
      SubmittedAt: formatDateTime(submission.submittedAtUtc),
    }));

    exportRowsToCsv("submissions.csv", rows);
  }

  function clearFilters() {
    setSearchText("");
    setSelectedFormId("all");
    setFromDate("");
    setToDate("");
    setSortMode("submitted-desc");
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-600 shadow-xl shadow-slate-200">
          <Loader2 className="animate-spin" size={20} />
          Loading submissions...
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Captured records"
        title="Submissions"
        description="Review submitted forms from Android signing devices and export captured submission records."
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
        <SummaryCard
          label="Total Submissions"
          value={submissions.length}
          icon={<ClipboardList size={20} />}
        />

        <SummaryCard
          label="Visible Results"
          value={filteredSubmissions.length}
          icon={<Search size={20} />}
        />

        <SummaryCard
          label="Form Types"
          value={formIdOptions.length}
          icon={<FileText size={20} />}
        />
      </div>

      <div className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-blue-600" />
          <h3 className="font-black text-slate-950">Filter submissions</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-bold text-slate-600">
              Search
            </label>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
              <Search size={18} className="text-slate-400" />

              <input
                className="w-full border-0 bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:shadow-none"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by submission ID or form ID..."
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-600">
              Form
            </label>

            <select
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700"
              value={selectedFormId}
              onChange={(event) => setSelectedFormId(event.target.value)}
            >
              <option value="all">All forms</option>

              {formIdOptions.map((formId) => (
                <option key={formId} value={formId}>
                  {formId}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-600">
              From
            </label>

            <input
              type="date"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-600">
              To
            </label>

            <input
              type="date"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-600">
              Sort
            </label>

            <select
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700"
              value={sortMode}
              onChange={(event) =>
                setSortMode(event.target.value as SubmissionSortMode)
              }
            >
              <option value="submitted-desc">Newest first</option>
              <option value="submitted-asc">Oldest first</option>
              <option value="formId-asc">Form ID A-Z</option>
              <option value="version-desc">Version high-low</option>
              <option value="version-asc">Version low-high</option>
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-slate-500">
            Showing{" "}
            <span className="font-bold text-slate-900">
              {filteredSubmissions.length}
            </span>{" "}
            of{" "}
            <span className="font-bold text-slate-900">
              {submissions.length}
            </span>{" "}
            submissions.
          </p>

          <button
            onClick={clearFilters}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Clear filters
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        {filteredSubmissions.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-slate-100 text-slate-500">
              <ClipboardList size={24} />
            </div>

            <h3 className="mt-4 text-lg font-black text-slate-950">
              No submissions found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No submissions matched your current filters.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Submission
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Form
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Version
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Submitted
                    </th>
                    <th className="p-4 text-right text-xs font-black uppercase tracking-wide text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {pagedSubmissions.map((submission) => (
                    <tr
                      key={submission.submissionId}
                      className="border-t border-slate-200 transition hover:bg-slate-50"
                    >
                      <td className="p-4">
                        <Link
                          to={`/submissions/${submission.submissionId}`}
                          className="font-black text-slate-950 hover:text-blue-600"
                        >
                          Submission
                        </Link>

                        <p className="mt-1 max-w-[320px] truncate text-xs text-slate-500">
                          {submission.submissionId}
                        </p>
                      </td>

                      <td className="p-4">
                        <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                          {submission.formId}
                        </span>
                      </td>

                      <td className="p-4 text-sm font-bold text-slate-700">
                        v{submission.formVersion}
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                          <CalendarDays size={16} />
                          {formatDateTime(submission.submittedAtUtc)}
                        </div>
                      </td>

                      <td className="p-4 text-right">
                        <Link
                          to={`/submissions/${submission.submissionId}`}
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
              totalItems={filteredSubmissions.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>
    </div>
  );
}