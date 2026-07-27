import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { createSigningJob, getForms } from "../api/apiClient";
import PageHeader from "../components/ui/PageHeader";
import type { FormListItem } from "../types/adminTypes";

type CreateJobResponse = {
  jobId?: string;
};

export default function CreateSigningJobPage() {
  const navigate = useNavigate();

  const [forms, setForms] = useState<FormListItem[]>([]);
  const [loadingForms, setLoadingForms] = useState(true);
  const [formsError, setFormsError] = useState("");

  const [title, setTitle] = useState("Verification for Ama Mensah");
  const [formId, setFormId] = useState("");
  const [customerName, setCustomerName] = useState("Ama Mensah");
  const [externalReference, setExternalReference] = useState("ERP-CUST-0001");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    getForms(false)
      .then((data) => {
        const loadedForms = data as FormListItem[];
        const activeForms = loadedForms.filter((form) => form.isActive);

        setForms(activeForms);

        const preferredForm =
          activeForms.find(
            (form) => form.formId === "field-customer-verification"
          ) ?? activeForms[0];

        if (preferredForm) {
          setFormId(preferredForm.formId);
        }
      })
      .catch((error) => {
        const message =
          error instanceof Error ? error.message : "Could not load forms.";

        setFormsError(message);
      })
      .finally(() => {
        setLoadingForms(false);
      });
  }, []);

  const selectedForm = useMemo(() => {
    return forms.find((form) => form.formId === formId);
  }, [forms, formId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSubmitError("");

    if (!title.trim()) {
      setSubmitError("Job title is required.");
      return;
    }

    if (!formId.trim()) {
      setSubmitError("Please select a form.");
      return;
    }

    if (!customerName.trim()) {
      setSubmitError("Customer name is required.");
      return;
    }

    try {
      setSubmitting(true);

      const response = (await createSigningJob({
        title: title.trim(),
        formId: formId.trim(),
        customerName: customerName.trim(),
        externalReference: externalReference.trim(),
        status: "Pending",
      })) as CreateJobResponse;

      if (response?.jobId) {
        navigate(`/signing-jobs/${response.jobId}`);
        return;
      }

      navigate("/signing-jobs");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not create signing job.";

      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <PageHeader
          eyebrow="Workflow Queue"
          title="Create Signing Job"
          description="Create an assigned job that a FieldOfficer will complete from the Android Wacom app."
        />

        <Link
          to="/signing-jobs"
          className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-center text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          Back to Jobs
        </Link>
      </div>

      {formsError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          {formsError}
        </div>
      )}

      {submitError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          {submitError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-5">
          <h2 className="text-lg font-black text-slate-950">Job Details</h2>
          <p className="mt-1 text-sm text-slate-600">
            Use the prepared test data below to create a job quickly.
          </p>
        </div>

        <div className="grid gap-6 p-6 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-bold text-slate-800">
              Job Title
            </label>
            <input
              className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Verification for Ama Mensah"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-800">
              Form
            </label>

            <select
              className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
              value={formId}
              onChange={(event) => setFormId(event.target.value)}
              disabled={loadingForms || forms.length === 0}
            >
              {loadingForms && <option>Loading forms...</option>}

              {!loadingForms && forms.length === 0 && (
                <option>No active forms available</option>
              )}

              {!loadingForms &&
                forms.map((form) => (
                  <option
                    key={`${form.formId}-${form.version}`}
                    value={form.formId}
                  >
                    {form.title} - Version {form.version}
                  </option>
                ))}
            </select>

            {selectedForm && (
              <p className="mt-2 text-xs text-slate-500">
                Selected Form ID: {selectedForm.formId}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-800">
              Customer Name
            </label>
            <input
              className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Ama Mensah"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-800">
              External Reference
            </label>
            <input
              className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
              value={externalReference}
              onChange={(event) => setExternalReference(event.target.value)}
              placeholder="ERP-CUST-0001"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-800">
              Initial Status
            </label>
            <input
              className="w-full rounded-2xl border border-slate-300 bg-slate-100 px-4 py-3 text-sm text-slate-600"
              value="Pending"
              disabled
            />
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-6 py-5">
          <div className="flex flex-col gap-3 md:flex-row md:justify-end">
            <Link
              to="/signing-jobs"
              className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-center text-sm font-bold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={submitting || loadingForms || forms.length === 0}
              className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Creating..." : "Create Signing Job"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}