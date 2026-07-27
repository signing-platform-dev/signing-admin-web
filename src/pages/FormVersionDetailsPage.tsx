import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { getFormByIdAndVersion, restoreForm } from "../api/apiClient";
import PageHeader from "../components/ui/PageHeader";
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
    if (!form) {
      return;
    }

    const confirmed = window.confirm(
      `Restore ${form.formId}? The latest version will become active again.`
    );

    if (!confirmed) {
      return;
    }

    try {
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
    return <p>Loading form version...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  if (!form) {
    return <p>Form version not found.</p>;
  }

  return (
    <div>
      <div className="mb-6">
        <Link to="/forms" className="text-blue-600 hover:underline">
          ← Back to Forms
        </Link>
      </div>

      <PageHeader
        title={`${form.title} — Version ${form.version}`}
        description="Read-only view of a specific form version."
        action={
          form.isArchived ? (
            <button
              onClick={handleRestoreForm}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
            >
              Restore Form
            </button>
          ) : (
            <Link
              to={`/forms/${form.formId}`}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Open Latest Active
            </Link>
          )
        }
      />

      {actionError && (
        <div className="mb-4 rounded-lg bg-red-100 p-3 text-red-800">
          {actionError}
        </div>
      )}

      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <p className="text-sm text-slate-500">Form ID</p>
            <p className="font-semibold">{form.formId}</p>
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

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-4">
          <h3 className="font-bold text-slate-900">Fields in this version</h3>
        </div>

        <table className="w-full">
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
    </div>
  );
}