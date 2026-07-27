import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  Archive,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { archiveForm, getForms, restoreForm } from "../api/apiClient";
import { useAuth } from "../auth/AuthContext";
import PageHeader from "../components/ui/PageHeader";
import PaginationControls from "../components/ui/PaginationControls";
import type { FormListItem } from "../types/adminTypes";
import { formatDateTime, normalizeSearchText } from "../utils/formDisplay";

type FormSortMode =
  | "title-asc"
  | "formId-asc"
  | "version-desc"
  | "version-asc"
  | "updated-desc";

type FormStatusFilter = "all" | "active" | "archived";

function StatusBadge({ form }: { form: FormListItem }) {
  if (form.isArchived) {
    return (
      <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
        Archived
      </span>
    );
  }

  if (form.isActive) {
    return (
      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
        Active
      </span>
    );
  }

  return (
    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
      Inactive
    </span>
  );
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

export default function FormsPage() {
  const [forms, setForms] = useState<FormListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [includeArchived, setIncludeArchived] = useState(false);
  const [statusFilter, setStatusFilter] = useState<FormStatusFilter>("all");
  const [searchText, setSearchText] = useState("");
  const [sortMode, setSortMode] = useState<FormSortMode>("title-asc");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { hasPermission } = useAuth();
  const canManageForms = hasPermission("forms.manage");

  async function loadForms(showRefreshing = false) {
    try {
      setError("");

      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const data = (await getForms(includeArchived)) as FormListItem[];
      setForms(data);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to load forms.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadForms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includeArchived]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, sortMode, statusFilter, includeArchived, pageSize]);

  const stats = useMemo(() => {
    return {
      total: forms.length,
      active: forms.filter((form) => form.isActive && !form.isArchived).length,
      archived: forms.filter((form) => form.isArchived).length,
    };
  }, [forms]);

  const filteredForms = useMemo(() => {
    const search = normalizeSearchText(searchText);

    const result = [...forms].filter((form) => {
      const searchableText = normalizeSearchText(
        `${form.formId} ${form.title} ${form.version}`
      );

      const matchesSearch = searchableText.includes(search);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && !form.isArchived && form.isActive) ||
        (statusFilter === "archived" && form.isArchived);

      return matchesSearch && matchesStatus;
    });

    result.sort((a, b) => {
      if (sortMode === "title-asc") {
        return a.title.localeCompare(b.title);
      }

      if (sortMode === "formId-asc") {
        return a.formId.localeCompare(b.formId);
      }

      if (sortMode === "version-desc") {
        return b.version - a.version;
      }

      if (sortMode === "version-asc") {
        return a.version - b.version;
      }

      if (sortMode === "updated-desc") {
        return (
          new Date(b.updatedAtUtc).getTime() -
          new Date(a.updatedAtUtc).getTime()
        );
      }

      return 0;
    });

    return result;
  }, [forms, searchText, sortMode, statusFilter]);

  const pagedForms = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredForms.slice(startIndex, startIndex + pageSize);
  }, [filteredForms, currentPage, pageSize]);

  async function handleArchive(form: FormListItem) {
    const confirmed = window.confirm(
      `Archive ${form.formId}? Android users will no longer use this form for new submissions.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setActionError("");
      await archiveForm(form.formId);
      await loadForms(true);
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to archive form.");
      }
    }
  }

  async function handleRestore(form: FormListItem) {
    const confirmed = window.confirm(
      `Restore ${form.formId}? The latest version will become active again.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setActionError("");
      await restoreForm(form.formId);
      await loadForms(true);
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to restore form.");
      }
    }
  }

  function clearFilters() {
    setSearchText("");
    setStatusFilter("all");
    setSortMode("title-asc");
    setCurrentPage(1);
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-600 shadow-xl shadow-slate-200">
          <Loader2 className="animate-spin" size={20} />
          Loading forms...
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Form library"
        title="Forms"
        description="Manage dynamic form definitions used by Android tablets and signing workflows."
        action={
          canManageForms && (
            <Link
              to="/forms/create"
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-slate-300 transition hover:-translate-y-0.5 hover:bg-slate-800"
            >
              <Plus size={16} />
              Create Form
            </Link>
          )
        }
      />

      {(error || actionError) && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error || actionError}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <SummaryCard
          label="Total Forms"
          value={stats.total}
          icon={<FileText size={20} />}
          tone="slate"
        />

        <SummaryCard
          label="Active"
          value={stats.active}
          icon={<CheckCircle2 size={20} />}
          tone="emerald"
        />

        <SummaryCard
          label="Archived"
          value={stats.archived}
          icon={<Archive size={20} />}
          tone="red"
        />
      </div>

      <div className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-blue-600" />
          <h3 className="font-black text-slate-950">Filter forms</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-bold text-slate-600">
              Search Forms
            </label>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
              <Search size={18} className="text-slate-400" />

              <input
                className="w-full border-0 bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:shadow-none"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by title, form ID, or version..."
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
                setStatusFilter(event.target.value as FormStatusFilter)
              }
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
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
                setSortMode(event.target.value as FormSortMode)
              }
            >
              <option value="title-asc">Title A-Z</option>
              <option value="formId-asc">Form ID A-Z</option>
              <option value="version-desc">Version high-low</option>
              <option value="version-asc">Version low-high</option>
              <option value="updated-desc">Recently updated</option>
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <label className="flex items-center gap-2 text-sm font-bold text-slate-600">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(event) => setIncludeArchived(event.target.checked)}
              className="h-4 w-4"
            />
            Include archived forms
          </label>

          <div className="flex flex-col gap-3 md:flex-row">
            <button
              onClick={clearFilters}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Clear filters
            </button>

            <button
              onClick={() => loadForms(true)}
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
        {filteredForms.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-slate-100 text-slate-500">
              <FileText size={24} />
            </div>

            <h3 className="mt-4 text-lg font-black text-slate-950">
              No forms found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No forms matched your current search and filter settings.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Form
                    </th>
                    <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                      Version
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
                  {pagedForms.map((form) => (
                    <tr
                      key={`${form.formId}-${form.version}`}
                      className="border-t border-slate-200 transition hover:bg-slate-50"
                    >
                      <td className="p-4">
                        <Link
                          to={`/forms/${form.formId}`}
                          className="font-black text-slate-950 hover:text-blue-600"
                        >
                          {form.title}
                        </Link>

                        <p className="mt-1 text-xs text-slate-500">
                          {form.formId}
                        </p>
                      </td>

                      <td className="p-4">
                        <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                          v{form.version}
                        </span>
                      </td>

                      <td className="p-4">
                        <StatusBadge form={form} />
                      </td>

                      <td className="p-4 text-sm text-slate-500">
                        {formatDateTime(form.updatedAtUtc)}
                      </td>

                      <td className="p-4">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Link
                            to={`/forms/${form.formId}`}
                            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
                          >
                            <Eye size={16} />
                            View
                          </Link>

                          {canManageForms && (
                            <>
                              <Link
                                to={`/forms/${form.formId}/edit`}
                                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
                              >
                                <Pencil size={16} />
                                Edit
                              </Link>

                              <Link
                                to={`/forms/${form.formId}/new-version`}
                                className="inline-flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-bold text-blue-700 transition hover:bg-blue-100"
                              >
                                <Plus size={16} />
                                Version
                              </Link>

                              {form.isArchived ? (
                                <button
                                  onClick={() => handleRestore(form)}
                                  className="inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100"
                                >
                                  <RotateCcw size={16} />
                                  Restore
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleArchive(form)}
                                  className="inline-flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100"
                                >
                                  <Archive size={16} />
                                  Archive
                                </button>
                              )}
                            </>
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
              totalItems={filteredForms.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>
    </div>
  );
}