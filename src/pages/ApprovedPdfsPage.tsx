import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileCheck2,
  FileText,
  RefreshCw,
  RotateCcw,
  Search,
  Upload,
} from "lucide-react";
import {
  archiveApprovedPdf,
  getApprovedPdfBlob,
  getApprovedPdfs,
  restoreApprovedPdf,
  uploadApprovedPdf,
} from "../api/apiClient";
import { useAuth } from "../auth/AuthContext";
import PageHeader from "../components/ui/PageHeader";
import WorkspaceState from "../components/ui/WorkspaceState";
import { formatDateTime, normalizeSearchText } from "../utils/formDisplay";

type ApprovedPdf = {
  templateId: string;
  title: string;
  fileName: string;
  byteLength: number;
  pdfSha256: string;
  isActive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
};

const MAX_PDF_BYTES = 25 * 1024 * 1024;

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function PdfStatus({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">
      <CheckCircle2 size={13} aria-hidden="true" />
      Available in ERP
    </span>
  ) : (
    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">
      Archived
    </span>
  );
}

export default function ApprovedPdfsPage() {
  const [documents, setDocuments] = useState<ApprovedPdf[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const { hasPermission } = useAuth();
  const canManage = hasPermission("forms.manage");

  async function loadDocuments(showRefreshing = false) {
    try {
      if (showRefreshing) {
        setRefreshing(true);
        setActionError("");
      } else {
        setLoading(true);
        setLoadError("");
      }
      const data = (await getApprovedPdfs(includeArchived)) as ApprovedPdf[];
      setDocuments(Array.isArray(data) ? data : []);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load approved PDFs.";
      if (showRefreshing) setActionError(message);
      else setLoadError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void loadDocuments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includeArchived]);

  const visibleDocuments = useMemo(() => {
    const search = normalizeSearchText(searchText);
    return documents
      .filter((document) => normalizeSearchText(`${document.title} ${document.fileName} ${document.pdfSha256}`).includes(search))
      .sort((left, right) => new Date(right.updatedAtUtc).getTime() - new Date(left.updatedAtUtc).getTime());
  }, [documents, searchText]);

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage) return;

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setActionError("Enter a document title.");
      return;
    }
    if (!file) {
      setActionError("Choose a PDF file to approve.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setActionError("Only PDF files can be added to the approved library.");
      return;
    }
    if (file.size <= 0 || file.size > MAX_PDF_BYTES) {
      setActionError("The PDF must be 25 MB or smaller.");
      return;
    }

    try {
      setUploading(true);
      setActionError("");
      setSuccessMessage("");
      await uploadApprovedPdf(cleanTitle, file);
      setTitle("");
      setFile(null);
      const input = document.getElementById("approved-pdf-file") as HTMLInputElement | null;
      if (input) input.value = "";
      setSuccessMessage(`“${cleanTitle}” is approved and is now available to the ERP catalog.`);
      await loadDocuments(true);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to approve the PDF.");
    } finally {
      setUploading(false);
    }
  }

  async function setDocumentActive(document: ApprovedPdf, active: boolean) {
    if (!canManage) return;
    const message = active
      ? `Restore “${document.title}” to the ERP approved PDF catalog?`
      : `Archive “${document.title}”? It will no longer appear as an approved PDF choice in the ERP.`;
    if (!window.confirm(message)) return;

    try {
      setActionError("");
      setSuccessMessage("");
      if (active) await restoreApprovedPdf(document.templateId);
      else await archiveApprovedPdf(document.templateId);
      setSuccessMessage(active ? "Approved PDF restored to the ERP catalog." : "Approved PDF archived from the ERP catalog.");
      await loadDocuments(true);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to update the approved PDF.");
    }
  }

  async function openDocument(document: ApprovedPdf, download: boolean) {
    try {
      setActionError("");
      const blob = await getApprovedPdfBlob(document.templateId);
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = url;
      link.target = download ? "_self" : "_blank";
      link.rel = "noopener noreferrer";
      if (download) link.download = document.fileName;
      window.document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not open the approved PDF.");
    }
  }

  if (loading) {
    return <WorkspaceState kind="loading" title="Loading approved PDFs" message="Retrieving the tenant's governed PDF library." />;
  }

  if (loadError) {
    return (
      <WorkspaceState
        kind="error"
        title="Could not load approved PDFs"
        message={loadError}
        action={
          <button type="button" onClick={() => void loadDocuments()} className="rounded-2xl bg-slate-950 px-4 py-2 text-sm font-bold text-white">
            Try again
          </button>
        }
      />
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Governed document library"
        title="Approved PDFs"
        description="Approve reusable PDF documents once. Active documents become selectable inside the connected ERP without requiring staff to upload the same file again."
        action={
          <Link to="/forms" className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50">
            <ArrowLeft size={16} aria-hidden="true" />
            Dynamic Forms
          </Link>
        }
      />

      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 px-5 py-4 text-sm text-blue-950 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <FileCheck2 className="mt-0.5 shrink-0 text-blue-700" size={20} aria-hidden="true" />
          <div>
            <p className="font-black">One tenant library, shared with its ERP connection</p>
            <p className="mt-1 text-blue-800">Only active approved PDFs appear in the ERP. A one-off PDF can still be uploaded directly from the ERP when it is not in this library.</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-black text-blue-700 shadow-sm">
          {documents.filter((document) => document.isActive).length} active
        </span>
      </div>

      {actionError && <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800" role="alert">{actionError}</div>}
      {successMessage && <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800" role="status">{successMessage}</div>}

      {canManage && (
        <form onSubmit={handleUpload} className="mb-6 rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
              <Upload size={20} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-950">Approve a reusable PDF</h2>
              <p className="mt-1 text-sm text-slate-500">The file is stored inside this tenant's database and its SHA-256 digest is checked before ERP use.</p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr_auto] lg:items-end">
            <label className="block text-sm font-bold text-slate-700">
              Document title
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Approved retail loan agreement"
                maxLength={180}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-950 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                disabled={uploading}
                required
              />
            </label>

            <label className="block text-sm font-bold text-slate-700">
              PDF document
              <input
                id="approved-pdf-file"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="mt-2 block w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 file:mr-3 file:rounded-xl file:border-0 file:bg-slate-950 file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
                disabled={uploading}
                required
              />
            </label>

            <button
              type="submit"
              disabled={uploading}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-blue-700 px-5 py-3 text-sm font-black text-white shadow-lg shadow-blue-200 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload size={16} aria-hidden="true" />
              {uploading ? "Approving…" : "Approve PDF"}
            </button>
          </div>
          <p className="mt-3 text-xs font-medium text-slate-500">PDF only · maximum 25 MB · archiving removes it from new ERP selections without deleting its audit history.</p>
        </form>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm sm:max-w-xl">
          <Search size={18} className="text-slate-400" aria-hidden="true" />
          <input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search approved PDFs…"
            className="w-full border-0 bg-transparent py-3 text-sm text-slate-950 outline-none placeholder:text-slate-400"
          />
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-bold text-slate-600">
            <input type="checkbox" checked={includeArchived} onChange={(event) => setIncludeArchived(event.target.checked)} className="h-4 w-4" />
            Show archived
          </label>
          <button
            type="button"
            onClick={() => void loadDocuments(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      <section className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
        {visibleDocuments.length === 0 ? (
          <div className="p-8">
            <WorkspaceState
              kind="empty"
              title={documents.length ? "No matching PDFs" : "No approved PDFs yet"}
              message={documents.length ? "Try another search or include archived documents." : "Approve the first reusable PDF to make it available to the connected ERP."}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px]">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Document</th>
                  <th className="px-5 py-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Status</th>
                  <th className="px-5 py-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Integrity</th>
                  <th className="px-5 py-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Updated</th>
                  <th className="px-5 py-4 text-right text-xs font-black uppercase tracking-wide text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleDocuments.map((document) => (
                  <tr key={document.templateId} className="border-t border-slate-100 transition hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700">
                          <FileText size={18} aria-hidden="true" />
                        </div>
                        <div>
                          <p className="font-black text-slate-950">{document.title}</p>
                          <p className="mt-1 text-xs font-medium text-slate-500">{document.fileName} · {formatBytes(document.byteLength)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><PdfStatus active={document.isActive} /></td>
                    <td className="px-5 py-4">
                      <p className="font-mono text-xs font-bold text-slate-600" title={document.pdfSha256}>SHA-256 {document.pdfSha256.slice(0, 12)}…</p>
                    </td>
                    <td className="px-5 py-4 text-sm font-medium text-slate-500">{formatDateTime(document.updatedAtUtc)}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button type="button" onClick={() => void openDocument(document, false)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">
                          <FileText size={15} aria-hidden="true" /> View
                        </button>
                        <button type="button" onClick={() => void openDocument(document, true)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">
                          <Download size={15} aria-hidden="true" /> Download
                        </button>
                        {canManage && (document.isActive ? (
                          <button type="button" onClick={() => void setDocumentActive(document, false)} className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-100">
                            <Archive size={15} aria-hidden="true" /> Archive
                          </button>
                        ) : (
                          <button type="button" onClick={() => void setDocumentActive(document, true)} className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-100">
                            <RotateCcw size={15} aria-hidden="true" /> Restore
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
