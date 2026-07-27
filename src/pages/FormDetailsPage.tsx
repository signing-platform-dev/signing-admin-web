import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  archiveForm,
  getFormById,
  getFormVersions,
  restoreForm,
} from "../api/apiClient";
import { useAuth } from "../auth/AuthContext";
import PageHeader from "../components/ui/PageHeader";
import type { FormDetails, FormVersionListItem } from "../types/adminTypes";
import { formatDateTime } from "../utils/formDisplay";

function getStatusBadgeClass(isActive: boolean, isArchived: boolean): string {
  if (isArchived) {
    return "bg-red-100 text-red-800";
  }

  if (isActive) {
    return "bg-green-100 text-green-800";
  }

  return "bg-slate-100 text-slate-700";
}

function getStatusText(isActive: boolean, isArchived: boolean): string {
  if (isArchived) {
    return "Archived";
  }

  if (isActive) {
    return "Active";
  }

  return "Inactive";
}

export default function FormDetailsPage() {
  const { formId } = useParams();
  const navigate = useNavigate();

  const { hasPermission } = useAuth();
  const canManageForms = hasPermission("forms.manage");

  const [form, setForm] = useState<FormDetails | null>(null);
  const [versions, setVersions] = useState<FormVersionListItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    async function loadForm() {
      if (!formId) {
        setError("Form ID was not found in the URL.");
        setLoading(false);
        return;
      }

      try {
        // Loads the latest active form.
        const formData = (await getFormById(formId)) as FormDetails;
        setForm(formData);

        // Loads all versions for the Version History table.
        const versionData = (await getFormVersions(
          formId
        )) as FormVersionListItem[];

        setVersions(versionData);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Failed to load form details.");
        }
      } finally {
        setLoading(false);
      }
    }

    loadForm();
  }, [formId]);

  async function handleArchiveForm() {
    if (!form) {
      return;
    }

    const confirmed = window.confirm(
      `Archive ${form.formId}? Android users will no longer use this form for new submissions.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setActionError("");
      await archiveForm(form.formId);
      navigate("/forms");
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError("Failed to archive form.");
      }
    }
  }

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
    return <p>Loading form details...</p>;
  }

  if (error) {
    return (
      <div>
        <Link to="/forms" className="text-blue-600 hover:underline">
          ← Back to Forms
        </Link>

        <p className="mt-6 text-red-600">{error}</p>
      </div>
    );
  }

  if (!form) {
    return <p>Form not found.</p>;
  }

  return (
    <div>
      <div className="mb-6">
        <Link to="/forms" className="text-blue-600 hover:underline">
          ← Back to Forms
        </Link>
      </div>

      <PageHeader
        title={form.title}
        description={`Form ID: ${form.formId} • Version ${form.version}`}
        action={
          canManageForms ? (
            <div className="flex flex-wrap gap-2">
              <Link
                to={`/forms/${form.formId}/new-version`}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Create New Version
              </Link>

              <Link
                to={`/forms/${form.formId}/edit`}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Edit Current Version
              </Link>

              {form.isArchived ? (
                <button
                  onClick={handleRestoreForm}
                  className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                >
                  Restore Form
                </button>
              ) : (
                <button
                  onClick={handleArchiveForm}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Archive Form
                </button>
              )}
            </div>
          ) : undefined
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
              className={`mt-1 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${getStatusBadgeClass(
                form.isActive,
                form.isArchived
              )}`}
            >
              {getStatusText(form.isActive, form.isArchived)}
            </span>
          </div>

          <div>
            <p className="text-sm text-slate-500">Total Fields</p>
            <p className="font-semibold">{form.fields.length}</p>
          </div>
        </div>
      </div>

      <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-4">
          <h3 className="font-bold text-slate-900">Current Version Fields</h3>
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

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-4">
          <h3 className="font-bold text-slate-900">Version History</h3>
        </div>

        {versions.length === 0 ? (
          <p className="p-4 text-slate-600">No versions found.</p>
        ) : (
          <table className="w-full">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-3 text-left">Version</th>
                <th className="p-3 text-left">Title</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-left">Updated</th>
                <th className="p-3 text-left">Actions</th>
              </tr>
            </thead>

            <tbody>
              {versions.map((versionItem) => (
                <tr
                  key={versionItem.version}
                  className="border-t border-slate-200"
                >
                  <td className="p-3">{versionItem.version}</td>
                  <td className="p-3">{versionItem.title}</td>

                  <td className="p-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${getStatusBadgeClass(
                        versionItem.isActive,
                        versionItem.isArchived
                      )}`}
                    >
                      {getStatusText(
                        versionItem.isActive,
                        versionItem.isArchived
                      )}
                    </span>
                  </td>

                  <td className="p-3">
                    {formatDateTime(versionItem.updatedAtUtc)}
                  </td>

                  <td className="p-3">
                    <Link
                      to={`/forms/${versionItem.formId}/versions/${versionItem.version}`}
                      className="text-blue-600 hover:underline"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}