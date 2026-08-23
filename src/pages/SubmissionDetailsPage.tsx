import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Download,
  Eye,
  FileText,
  Hash,
  Loader2,
} from "lucide-react";
import {
  getFormByIdAndVersion,
  getSubmissionById,
  getSubmissionPdfBlob,
} from "../api/apiClient";
import type { FormDetails, SubmissionDetails } from "../types/adminTypes";
import { buildAnswerDisplayRows, formatDateTime } from "../utils/formDisplay";

function InfoTile({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-blue-700 shadow-sm">
        {icon}
      </div>

      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 break-words font-black text-slate-950">{value}</p>
    </div>
  );
}

export default function SubmissionDetailsPage() {
  const { submissionId } = useParams();

  const [submission, setSubmission] = useState<SubmissionDetails | null>(null);
  const [form, setForm] = useState<FormDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  useEffect(() => {
    async function loadSubmissionDetails() {
      if (!submissionId) {
        setError("Submission ID was not found in the URL.");
        setLoading(false);
        return;
      }

      try {
        const submissionData = (await getSubmissionById(
          submissionId
        )) as SubmissionDetails;

        setSubmission(submissionData);

        try {
          const formData = (await getFormByIdAndVersion(
            submissionData.formId,
            submissionData.formVersion
          )) as FormDetails;

          setForm(formData);
        } catch {
          setWarning(
            "The form definition could not be loaded, so field IDs are shown instead of friendly labels."
          );
        }
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Something went wrong while loading the submission.");
        }
      } finally {
        setLoading(false);
      }
    }

    loadSubmissionDetails();
  }, [submissionId]);

  async function loadPdfBlob() {
    if (!submission) return null;

    try {
      setPdfBusy(true);
      setError("");
      return await getSubmissionPdfBlob(submission.submissionId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the PDF.");
      return null;
    } finally {
      setPdfBusy(false);
    }
  }

  async function viewPdf() {
    const blob = await loadPdfBlob();
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function downloadPdf() {
    const blob = await loadPdfBlob();
    if (!blob || !submission) return;

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${submission.formId}-${submission.submissionId}.pdf`;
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
          Loading submission details...
        </div>
      </div>
    );
  }

  if (error && !submission) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
        {error}
      </div>
    );
  }

  if (!submission) {
    return <p>Submission not found.</p>;
  }

  const answerRows = buildAnswerDisplayRows(
    submission.answersJson,
    form?.fields ?? []
  );

  return (
    <div>
      <div className="mb-6">
        <Link
          to="/submissions"
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Back to Submissions
        </Link>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      {warning && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800">
          <AlertTriangle size={18} />
          {warning}
        </div>
      )}

      <div className="mb-6 overflow-hidden rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-blue-600">
              Captured record
            </p>

            <h1 className="text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
              Submission Details
            </h1>

            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-500 md:text-base">
              Review captured answers, signature status, form metadata, and
              generated PDF output.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={viewPdf}
              disabled={pdfBusy}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:opacity-50"
            >
              <Eye size={16} />
              View PDF
            </button>

            <button
              type="button"
              onClick={downloadPdf}
              disabled={pdfBusy}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            >
              <Download size={16} />
              Download PDF
            </button>
          </div>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <InfoTile label="Submission ID" value={submission.submissionId} icon={<Hash size={20} />} />
        <InfoTile label="Form" value={form?.title ?? submission.formId} icon={<FileText size={20} />} />
        <InfoTile label="Version" value={`v${submission.formVersion}`} icon={<ClipboardList size={20} />} />
        <InfoTile label="Submitted At" value={formatDateTime(submission.submittedAtUtc)} icon={<CalendarDays size={20} />} />
      </div>

      <div className="mb-6 overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/85 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <div className="border-b border-slate-200/80 p-5">
          <h3 className="text-lg font-black text-slate-950">Answers</h3>
          <p className="mt-1 text-sm text-slate-500">
            Friendly field labels are shown when the matching form definition is available.
          </p>
        </div>

        {answerRows.length === 0 ? (
          <p className="p-6 text-slate-600">No answers found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Field</th>
                  <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Answer</th>
                  <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Field ID</th>
                  <th className="p-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">Type</th>
                </tr>
              </thead>

              <tbody>
                {answerRows.map((row) => (
                  <tr key={row.fieldId} className="border-t border-slate-200 transition hover:bg-slate-50">
                    <td className="p-4">
                      <p className="font-black text-slate-950">{row.label}</p>
                      {row.isUnknownField && (
                        <span className="mt-2 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">Unknown field</span>
                      )}
                    </td>
                    <td className="p-4 text-sm font-semibold text-slate-700">{row.valueText}</td>
                    <td className="p-4">
                      <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">{row.fieldId}</span>
                    </td>
                    <td className="p-4 text-sm text-slate-500">{row.type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <details className="rounded-[1.75rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
        <summary className="cursor-pointer text-lg font-black text-slate-950">Raw Answers JSON</summary>
        <pre className="mt-4 max-h-[420px] overflow-auto rounded-2xl bg-slate-950 p-4 text-sm leading-6 text-slate-100">
          {submission.answersJson}
        </pre>
      </details>
    </div>
  );
}
