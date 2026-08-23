import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileText,
  Hash,
  Loader2,
  RefreshCw,
  TimerReset,
  UserRound,
  Workflow,
  XCircle,
} from "lucide-react";
import {
  getSigningJobById,
  getSubmissionPdfBlob,
  updateSigningJobStatus,
} from "../api/apiClient";
import type { SigningJobDetails } from "../types/adminTypes";
import {
  formatDateTime,
  formatStatusText,
  getStatusBadgeClass,
} from "../utils/formDisplay";

function DetailCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | null | undefined;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-blue-700 shadow-sm">
        {icon}
      </div>

      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 break-words font-black text-slate-950">
        {value || "—"}
      </p>
    </div>
  );
}

function TimelineItem({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | null | undefined;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-blue-700 shadow-sm">
        {icon}
      </div>

      <div>
        <p className="text-sm font-bold text-slate-500">{label}</p>
        <p className="mt-1 font-black text-slate-950">{value || "—"}</p>
      </div>
    </div>
  );
}

function extractSubmissionIdFromSignedFileName(
  signedFileName: string | null | undefined
): string | null {
  if (!signedFileName) return null;
  if (!signedFileName.startsWith("submission-")) return null;
  if (!signedFileName.endsWith(".pdf")) return null;
  return signedFileName.replace("submission-", "").replace(".pdf", "");
}

export default function SigningJobDetailsPage() {
  const { jobId } = useParams();

  const [job, setJob] = useState<SigningJobDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState("");

  async function loadJob() {
    if (!jobId) {
      setError("Job ID was not found in the URL.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const data = (await getSigningJobById(jobId)) as SigningJobDetails;
      setJob(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load signing job.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadJob();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  async function changeStatus(
    status: "Pending" | "InProgress" | "Completed" | "Failed"
  ) {
    if (!jobId) return;

    let failureReason: string | null = null;
    if (status === "Failed") {
      failureReason = window.prompt("Enter failure reason:") ?? "";
      if (!failureReason.trim()) return;
    }

    try {
      setUpdating(true);
      setError("");
      await updateSigningJobStatus(jobId, { status, failureReason });
      await loadJob();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update signing job status.");
    } finally {
      setUpdating(false);
    }
  }

  async function loadSignedPdfBlob() {
    const submissionId = extractSubmissionIdFromSignedFileName(job?.signedFileName);
    if (!submissionId) {
      setError("Could not find the submission ID from the signed file name.");
      return null;
    }

    try {
      setPdfBusy(true);
      setError("");
      return await getSubmissionPdfBlob(submissionId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the signed PDF.");
      return null;
    } finally {
      setPdfBusy(false);
    }
  }

  async function openSignedPdf() {
    const blob = await loadSignedPdfBlob();
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function downloadSignedPdf() {
    const blob = await loadSignedPdfBlob();
    if (!blob || !job) return;

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = job.signedFileName || `signed-${job.jobId}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-600 shadow-xl shadow-slate-200">
          <Loader2 className="animate-spin" size={20} />
          Loading signing job...
        </div>
      </div>
    );
  }

  if (error && !job) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
        {error}
      </div>
    );
  }

  if (!job) return <p>Signing job not found.</p>;

  const submissionId = extractSubmissionIdFromSignedFileName(job.signedFileName);
  const canViewPdf =
    job.status === "Completed" &&
    Boolean(job.signedFileName) &&
    Boolean(submissionId);

  return (
    <div>
      <div className="mb-6">
        <Link
          to="/signing-jobs"
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Back to Signing Jobs
        </Link>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      <div className="mb-6 overflow-hidden rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-blue-600">
              Workflow record
            </p>
            <h1 className="text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
              {job.title}
            </h1>
            <p className="mt-3 max-w-3xl break-words text-sm leading-6 text-slate-500">
              {job.jobId}
            </p>
          </div>

          <span
            className={`w-fit rounded-full px-4 py-2 text-sm font-black ${getStatusBadgeClass(job.status)}`}
          >
            {formatStatusText(job.status)}
          </span>
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            onClick={loadJob}
            disabled={updating}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={() => changeStatus("Pending")}
            disabled={updating}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
          >
            <TimerReset size={16} />
            Mark Pending
          </button>

          <button
            onClick={() => changeStatus("InProgress")}
            disabled={updating}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
          >
            <Clock3 size={16} />
            Mark In Progress
          </button>

          <button
            onClick={() => changeStatus("Failed")}
            disabled={updating}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
          >
            <XCircle size={16} />
            Mark Failed
          </button>

          {canViewPdf && (
            <>
              <button
                onClick={openSignedPdf}
                disabled={pdfBusy}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:opacity-50"
              >
                <Eye size={16} />
                View Signed PDF
              </button>

              <button
                onClick={downloadSignedPdf}
                disabled={pdfBusy}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Download size={16} />
                Download PDF
              </button>
            </>
          )}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <DetailCard label="External Reference" value={job.externalReference} icon={<Hash size={20} />} />
        <DetailCard label="Customer Name" value={job.customerName} icon={<UserRound size={20} />} />
        <DetailCard label="Form ID" value={job.formId} icon={<FileText size={20} />} />
        <DetailCard label="Original File" value={job.originalFileName} icon={<Workflow size={20} />} />
        <DetailCard label="Signed File" value={job.signedFileName} icon={<CheckCircle2 size={20} />} />
        <DetailCard label="Submission ID" value={submissionId} icon={<Hash size={20} />} />
      </div>

      {job.failureReason && (
        <div className="mb-6 flex items-start gap-3 rounded-[1.75rem] border border-red-200 bg-red-50 p-6 text-red-800">
          <AlertTriangle size={22} />
          <div>
            <h3 className="text-lg font-black text-red-900">Failure Reason</h3>
            <p className="mt-2 leading-6">{job.failureReason}</p>
          </div>
        </div>
      )}

      <div className="rounded-[1.75rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <h3 className="mb-5 text-lg font-black text-slate-950">Timeline</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <TimelineItem label="Created" value={formatDateTime(job.createdAtUtc)} icon={<CalendarDays size={20} />} />
          <TimelineItem label="Updated" value={formatDateTime(job.updatedAtUtc)} icon={<RefreshCw size={20} />} />
          <TimelineItem label="Picked Up" value={job.pickedUpAtUtc ? formatDateTime(job.pickedUpAtUtc) : null} icon={<Clock3 size={20} />} />
          <TimelineItem label="Completed" value={job.completedAtUtc ? formatDateTime(job.completedAtUtc) : null} icon={<CheckCircle2 size={20} />} />
        </div>
      </div>
    </div>
  );
}
