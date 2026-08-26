import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { getFormByIdAndVersion, restoreForm } from "../api/apiClient";
import { useAuth } from "../auth/AuthContext";
import PageHeader from "../components/ui/PageHeader";
import WorkspaceState from "../components/ui/WorkspaceState";
import type { FormDetails } from "../types/adminTypes";

function getFormStatusText(form: FormDetails): string {
  if (form.isArchived) {
    return "Archived";
  }

  if (form.isActive) {
    return "Active";
  }

  return "Inactive";
}

function getFormStatusClass(form: FormDetails): string {
  if (form.isArchived) {
    return "bg-red-100 text-red-800";
  }

  if (form.isActive) {
    return "bg-green-100 text-green-800";
  }

  return "bg-slate-100 text-slate-700";
}

export default function FormVersionDetailsPage() {
  const { formId, version } = useParams();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canManageForms = hasPermission("forms.manage");

  const [form, setForm] = useState<FormDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    async function loadVersion() {
      if (!formId || !version) {
        setError("Form ID or version was not found in the URL.");
        setLoading(false);
        return;
      }

      const versionNumber = Number(version);

      if (!Number.isInteger(versionNumber)) {
        setError("Invalid form version.");
        setLoading(false);
        return;
      }

      try {
        const data = (await getFormByIdAndVersion(
          formId,
          versionNumber
        )) as FormDetails;

        setForm(data);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Failed to load form version.");
        }
      } finally {
        setLoading(false);
      }
    }

    loadVersion();
  }, [formId, version]);

  async function handleRestoreForm() {
    if (!form || !canManageForms) {
      return;
    }

    const confirmed = window.confirm(
      `Restore ${form.formId}? The latest version will become active again.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setActionError("");
      await restoreForm(form.formId);
      navigate(`/forms/${form.formId}`);
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to restore form.");
      }
    }
  }

  if (loading) {
    return (
      <WorkspaceState
        kind="loading"
        title="Loading form version"
        message="Retrieving this read-only version of the form definition."
      />
    );
  }

  if (error) {
    return (
      <WorkspaceState
        kind="error"
        title="Could not load this form version"
        message={error}
        action={
          <Link
            to="/forms"
            className="inline-flex rounded-2xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            Back to Forms
          </Link>
        }
      />
    );
  }

  if (!form) {
    return (
      <WorkspaceState
        kind="notFound"
        title="Form version not found"
        message="The requested form version is not available in this tenant workspace."
        action={
          <Link
            to="/forms"
            className="inline-flex rounded-2xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            Back to Forms
          </Link>
        }
      />
    );
  }

  const pageAction = form.isArchived ? (
    canManageForms ? (
      <button
        type="button"
        onClick={handleRestoreForm}
        className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800"
      >
        Restore Form
      </button>
    ) : undefined
  ) : (
    <Link
      to={`/forms/${form.formId}`}
      className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
    >
      Open Latest Active
    </Link>
  );

  return (
    <div>
      <div className="mb-6">
        <Link to="/forms" className="text-blue-700 hover:underline">
          ← Back to Forms
        </Link>
      </div>

      <PageHeader
        title={`${form.title} — Version ${form.version}`}
        description="Read-only view of a specific form version."
        action={pageAction}
      />

      {actionError && (
        <div
          className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800"
          role="alert"
        >
          {actionError}
        </div>
      )}

      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <p className="text-sm text-slate-500">Form ID</p>
            <p className="break-words font-semibold">{form.formId}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Version</p>
            <p className="font-semibold">{form.version}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Status</p>
            <span
              className={`mt-1 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${getFormStatusClass(
                form
              )}`}
            >
              {getFormStatusText(form)}
            </span>
          </div>

          <div>
            <p className="text-sm text-slate-500">Total Fields</p>
            <p className="font-semibold">{form.fields.length}</p>
          </div>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-4">
          <h2 className="font-bold text-slate-900">Fields in this version</h2>
        </div>

        {form.fields.length === 0 ? (
          <div className="p-6 text-sm text-slate-600" role="status">
            This form version does not contain any fields.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3 text-left">Field ID</th>
                  <th className="p-3 text-left">Label</th>
                  <th className="p-3 text-left">Type</th>
                  <th className="p-3 text-left">Required</th>
                  <th className="p-3 text-left">Options</th>
                </tr>
              </thead>

              <tbody>
                {form.fields.map((field) => (
                  <tr key={field.id} className="border-t border-slate-200">
                    <td className="p-3">{field.id}</td>
                    <td className="p-3">{field.label}</td>
                    <td className="p-3">{field.type}</td>
                    <td className="p-3">{field.required ? "Yes" : "No"}</td>
                    <td className="p-3">
                      {field.options.length > 0 ? field.options.join(", ") : "—"}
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
