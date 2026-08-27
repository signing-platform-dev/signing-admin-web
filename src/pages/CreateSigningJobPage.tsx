import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { createSigningJob, getForms } from "../api/apiClient";
import PageHeader from "../components/ui/PageHeader";
import WorkspaceState from "../components/ui/WorkspaceState";
import type { FormListItem } from "../types/adminTypes";

type CreateJobResponse = {
  jobId?: string;
};

export default function CreateSigningJobPage() {
  const navigate = useNavigate();

  const [forms, setForms] = useState<FormListItem[]>([]);
  const [loadingForms, setLoadingForms] = useState(true);
  const [formsError, setFormsError] = useState("");

  const [title, setTitle] = useState("");
  const [formId, setFormId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [externalReference, setExternalReference] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  async function loadActiveForms() {
    try {
      setLoadingForms(true);
      setFormsError("");

      const data = (await getForms(false)) as FormListItem[];
      const activeForms = data.filter(
        (form) => form.isActive && !form.isArchived
      );

      setForms(activeForms);

      if (
        formId &&
        !activeForms.some((form) => form.formId === formId)
      ) {
        setFormId("");
      }
    } catch (error) {
      setForms([]);
      setFormId("");
      setFormsError(
        error instanceof Error ? error.message : "Could not load active forms."
      );
    } finally {
      setLoadingForms(false);
    }
  }

  useEffect(() => {
    void loadActiveForms();
    // The first load deliberately leaves formId empty so the operator must
    // choose the intended form rather than inheriting a demo/default choice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedForm = useMemo(() => {
    return forms.find((form) => form.formId === formId);
  }, [forms, formId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSubmitError("");

    if (!title.trim()) {
      setSubmitError("Request title is required.");
      return;
    }

    if (!formId.trim()) {
      setSubmitError("Please select the form for this signing request.");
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
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Could not create the signing request."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <PageHeader
          eyebrow="Workflow queue"
          title="Create Signing Request"
          description="Create a signing request for an Android tablet workflow."
        />

        <Link
          to="/signing-jobs"
          className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-center text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          Back to Signing Requests
        </Link>
      </div>

      {loadingForms ? (
        <WorkspaceState
          kind="loading"
          title="Loading active forms"
          message="Retrieving the forms that can currently be selected for this signing request."
        />
      ) : formsError ? (
        <WorkspaceState
          kind="error"
          title="Could not load active forms"
          message={formsError}
          action={
            <button
              type="button"
              onClick={() => void loadActiveForms()}
              className="rounded-2xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
            >
              Try again
            </button>
          }
        />
      ) : forms.length === 0 ? (
        <WorkspaceState
          kind="empty"
          title="No active forms available"
          message="A signing request cannot be created until an active form definition is available for this tenant."
          action={
            <Link
              to="/forms"
              className="inline-flex rounded-2xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
            >
              Open Forms & Templates
            </Link>
          }
        />
      ) : (
        <>
          {submitError && (
            <div
              id="create-signing-request-error"
              className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800"
              role="alert"
            >
              {submitError}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
            aria-busy={submitting}
            aria-describedby={
              submitError ? "create-signing-request-error" : undefined
            }
          >
            <div className="border-b border-slate-200 bg-slate-50 px-6 py-5">
              <h2 className="text-lg font-black text-slate-950">
                Request Details
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Choose the intended active form and enter the request information.
                No customer or form is selected automatically.
              </p>
            </div>

            <div className="grid gap-6 p-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <label
                  htmlFor="signing-request-title"
                  className="mb-2 block text-sm font-bold text-slate-800"
                >
                  Request Title
                </label>
                <input
                  id="signing-request-title"
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm disabled:cursor-not-allowed disabled:bg-slate-100"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Example: Customer verification request"
                  disabled={submitting}
                />
              </div>

              <div>
                <label
                  htmlFor="signing-request-form"
                  className="mb-2 block text-sm font-bold text-slate-800"
                >
                  Form
                </label>

                <select
                  id="signing-request-form"
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm disabled:cursor-not-allowed disabled:bg-slate-100"
                  value={formId}
                  onChange={(event) => setFormId(event.target.value)}
                  disabled={submitting}
                  aria-describedby={
                    selectedForm ? "selected-signing-request-form" : undefined
                  }
                >
                  <option value="">Select an active form</option>

                  {forms.map((form) => (
                    <option
                      key={`${form.formId}-${form.version}`}
                      value={form.formId}
                    >
                      {form.title} - Version {form.version}
                    </option>
                  ))}
                </select>

                {selectedForm && (
                  <p
                    id="selected-signing-request-form"
                    className="mt-2 text-xs text-slate-500"
                  >
                    Selected Form ID: {selectedForm.formId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="signing-request-customer-name"
                  className="mb-2 block text-sm font-bold text-slate-800"
                >
                  Customer Name
                </label>
                <input
                  id="signing-request-customer-name"
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm disabled:cursor-not-allowed disabled:bg-slate-100"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Enter customer name"
                  disabled={submitting}
                />
              </div>

              <div>
                <label
                  htmlFor="signing-request-external-reference"
                  className="mb-2 block text-sm font-bold text-slate-800"
                >
                  External Reference
                </label>
                <input
                  id="signing-request-external-reference"
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm disabled:cursor-not-allowed disabled:bg-slate-100"
                  value={externalReference}
                  onChange={(event) => setExternalReference(event.target.value)}
                  placeholder="Optional external or ERP reference"
                  disabled={submitting}
                />
              </div>

              <div>
                <label
                  htmlFor="signing-request-initial-status"
                  className="mb-2 block text-sm font-bold text-slate-800"
                >
                  Initial Status
                </label>
                <input
                  id="signing-request-initial-status"
                  className="w-full rounded-2xl border border-slate-300 bg-slate-100 px-4 py-3 text-sm text-slate-600"
                  value="Pending"
                  disabled
                  readOnly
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
                  disabled={submitting}
                  className="rounded-2xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Creating..." : "Create Signing Request"}
                </button>
              </div>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
