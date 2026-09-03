import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  ClipboardList,
  Download,
  Eye,
  FileText,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  getDocumentRecords,
  getSignedPdfForJob,
  type DocumentRecordListItem,
} from "../api/documentRecordsApi";
import PageHeader from "../components/ui/PageHeader";
import PaginationControls from "../components/ui/PaginationControls";
import WorkspaceState from "../components/ui/WorkspaceState";
import { exportRowsToCsv } from "../utils/exportCsv";
import { formatDateTime, normalizeSearchText } from "../utils/formDisplay";

type RecordTypeFilter = "all" | "FormSubmission" | "SignedPdf";
type RecordSortMode = "recorded-desc" | "recorded-asc" | "title-asc";

function SummaryCard({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <div className="rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-black text-slate-950">{value}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-100" aria-hidden="true">
          {icon}
        </div>
      </div>
    </div>
  );
}

function recordTypeLabel(record: DocumentRecordListItem) {
  return record.recordType === "SignedPdf" ? "Signed PDF" : "Form submission";
}

export default function SubmissionsPage() {
  const [records, setRecords] = useState<DocumentRecordListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [recordType, setRecordType] = useState<RecordTypeFilter>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortMode, setSortMode] = useState<RecordSortMode>("recorded-desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  async function loadRecords() {
    try {
      setLoading(true);
      setError("");
      setRecords(await getDocumentRecords());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documents and records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadRecords();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, recordType, fromDate, toDate, sortMode, pageSize]);

  const filteredRecords = useMemo(() => {
    const search = normalizeSearchText(searchText);
    const result = records.filter((record) => {
      const searchableText = normalizeSearchText(
        `${record.signerName ?? ""} ${record.recordId} ${record.submissionId ?? ""} ${record.jobId ?? ""} ${record.externalReference ?? ""} ${record.title} ${record.formId ?? ""} ${record.formVersion ?? ""} ${record.fileName ?? ""}`
      );
      const recordedDate = new Date(record.recordedAtUtc);
      const matchesSearch = searchableText.includes(search);
      const matchesType = recordType === "all" || record.recordType === recordType;
      const matchesFromDate = !fromDate || recordedDate >= new Date(`${fromDate}T00:00:00`);
      const matchesToDate = !toDate || recordedDate <= new Date(`${toDate}T23:59:59`);
      return matchesSearch && matchesType && matchesFromDate && matchesToDate;
    });

    result.sort((a, b) => {
      if (sortMode === "recorded-desc") return new Date(b.recordedAtUtc).getTime() - new Date(a.recordedAtUtc).getTime();
      if (sortMode === "recorded-asc") return new Date(a.recordedAtUtc).getTime() - new Date(b.recordedAtUtc).getTime();
      return a.title.localeCompare(b.title);
    });

    return result;
  }, [records, searchText, recordType, fromDate, toDate, sortMode]);

  const pagedRecords = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredRecords.slice(startIndex, startIndex + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  const signedPdfCount = useMemo(
    () => records.filter((record) => record.recordType === "SignedPdf").length,
    [records]
  );

  function handleExportCsv() {
    const rows = filteredRecords.map((record) => ({
      Type: recordTypeLabel(record),
      SignerName: record.signerName ?? "",
      RecordId: record.recordId,
      SubmissionId: record.submissionId ?? "",
      JobId: record.jobId ?? "",
      ExternalReference: record.externalReference ?? "",
      Title: record.title,
      FormId: record.formId ?? "",
      FormVersion: record.formVersion ?? "",
      FileName: record.fileName ?? "",
      RecordedAtUtc: record.recordedAtUtc,
      RecordedAt: formatDateTime(record.recordedAtUtc),
    }));
    exportRowsToCsv("documents-and-records.csv", rows);
  }

  function clearFilters() {
    setSearchText("");
    setRecordType("all");
    setFromDate("");
    setToDate("");
    setSortMode("recorded-desc");
  }

  async function loadPdf(record: DocumentRecordListItem) {
    if (!record.jobId) return null;
    try {
      setPdfBusyId(record.recordId);
      setError("");
      return await getSignedPdfForJob(record.jobId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the signed PDF.");
      return null;
    } finally {
      setPdfBusyId(null);
    }
  }

  async function openSignedPdf(record: DocumentRecordListItem) {
    const blob = await loadPdf(record);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function downloadSignedPdf(record: DocumentRecordListItem) {
    const blob = await loadPdf(record);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = record.fileName || `signed-${record.jobId}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return <WorkspaceState kind="loading" title="Loading documents and records" message="Retrieving submitted forms and completed signed PDFs for this tenant." />;
  }

  if (error && records.length === 0) {
    return <WorkspaceState kind="error" title="Could not load documents and records" message={error} action={<button type="button" onClick={() => void loadRecords()} className="rounded-2xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800">Try again</button>} />;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Captured records"
        title="Documents & Records"
        description="Review submitted forms and completed signed PDF documents for this tenant, then open, download or export the records you need."
        action={<button type="button" onClick={handleExportCsv} disabled={filteredRecords.length === 0} className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-slate-300 transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"><Download size={16} aria-hidden="true" />Export CSV</button>}
      />

      {error && <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800" role="alert">{error}</div>}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <SummaryCard label="Total Records" value={records.length} icon={<ClipboardList size={20} />} />
        <SummaryCard label="Visible Results" value={filteredRecords.length} icon={<Search size={20} />} />
        <SummaryCard label="Signed PDFs" value={signedPdfCount} icon={<FileText size={20} />} />
      </div>

      <section className="mb-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2"><SlidersHorizontal size={18} className="text-blue-600" aria-hidden="true" /><h2 className="font-black text-slate-950">Filter records</h2></div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
          <div className="md:col-span-2">
            <label htmlFor="records-search" className="mb-2 block text-sm font-bold text-slate-600">Search</label>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
              <Search size={18} className="text-slate-400" aria-hidden="true" />
              <input id="records-search" className="w-full border-0 bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:shadow-none" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Signer, record ID, job ID, file or form..." />
            </div>
          </div>
          <div>
            <label htmlFor="records-type-filter" className="mb-2 block text-sm font-bold text-slate-600">Type</label>
            <select id="records-type-filter" className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700" value={recordType} onChange={(event) => setRecordType(event.target.value as RecordTypeFilter)}>
              <option value="all">All records</option>
              <option value="FormSubmission">Submitted forms</option>
              <option value="SignedPdf">Signed PDFs</option>
            </select>
          </div>
          <div>
            <label htmlFor="records-from-date" className="mb-2 block text-sm font-bold text-slate-600">From</label>
            <input id="records-from-date" type="date" className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
          </div>
          <div>
            <label htmlFor="records-to-date" className="mb-2 block text-sm font-bold text-slate-600">To</label>
            <input id="records-to-date" type="date" className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700" value={toDate} onChange={(event) => setToDate(event.target.value)} />
          </div>
          <div>
            <label htmlFor="records-sort" className="mb-2 block text-sm font-bold text-slate-600">Sort</label>
            <select id="records-sort" className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700" value={sortMode} onChange={(event) => setSortMode(event.target.value as RecordSortMode)}>
              <option value="recorded-desc">Newest first</option>
              <option value="recorded-asc">Oldest first</option>
              <option value="title-asc">Document A-Z</option>
            </select>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-slate-500" role="status">Showing <span className="font-bold text-slate-900">{filteredRecords.length}</span> of <span className="font-bold text-slate-900">{records.length}</span> records.</p>
          <button type="button" onClick={clearFilters} className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50">Clear filters</button>
        </div>
      </section>

      <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        {filteredRecords.length === 0 ? (
          <div className="p-6"><WorkspaceState kind="empty" title={records.length === 0 ? "No records yet" : "No records found"} message={records.length === 0 ? "No submitted forms or completed signed PDFs are available for this tenant yet." : "No records match the current search, type, date and sort filters."} /></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px]">
                <thead className="bg-slate-50"><tr><th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Record</th><th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Signer</th><th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Document / Form</th><th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Type</th><th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Recorded</th><th className="p-4 text-right text-xs font-black uppercase tracking-wide text-slate-500">Actions</th></tr></thead>
                <tbody>
                  {pagedRecords.map((record) => {
                    const isPdf = record.recordType === "SignedPdf";
                    const busy = pdfBusyId === record.recordId;
                    return (
                      <tr key={`${record.recordType}-${record.recordId}`} className="border-t border-slate-200 transition hover:bg-slate-50">
                        <td className="p-4">
                          {isPdf ? <p className="font-black text-slate-950">Signed PDF</p> : <Link to={`/submissions/${record.submissionId}`} className="font-black text-slate-950 hover:text-blue-700">Submission</Link>}
                          <p className="mt-1 max-w-[290px] truncate text-xs text-slate-500">{record.externalReference || record.recordId}</p>
                        </td>
                        <td className="p-4"><p className="font-black text-slate-950">{record.signerName?.trim() || "Unnamed / legacy record"}</p></td>
                        <td className="p-4">
                          <p className="max-w-[320px] font-bold text-slate-900">{isPdf ? (record.fileName || record.title) : record.title}</p>
                          {!isPdf && record.formVersion != null && <p className="mt-1 text-xs text-slate-500">Version {record.formVersion}</p>}
                        </td>
                        <td className="p-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${isPdf ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" : "bg-blue-50 text-blue-800 ring-1 ring-blue-200"}`}>{recordTypeLabel(record)}</span></td>
                        <td className="p-4 text-sm text-slate-500">{formatDateTime(record.recordedAtUtc)}</td>
                        <td className="p-4 text-right">
                          {isPdf ? (
                            <div className="flex justify-end gap-2">
                              <button type="button" disabled={busy} onClick={() => void openSignedPdf(record)} className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"><Eye size={16} aria-hidden="true" />View</button>
                              <button type="button" disabled={busy} onClick={() => void downloadSignedPdf(record)} className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-3 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"><Download size={16} aria-hidden="true" />Download</button>
                            </div>
                          ) : (
                            <Link to={`/submissions/${record.submissionId}`} className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"><Eye size={16} aria-hidden="true" />View</Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <PaginationControls currentPage={currentPage} pageSize={pageSize} totalItems={filteredRecords.length} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
          </>
        )}
      </div>
    </div>
  );
}
