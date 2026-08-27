import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { createFormVersion, getFormById } from "../api/apiClient";
import FormDesigner, {
  type FormDefinitionPayload,
} from "../components/forms/FormDesigner";
import PageHeader from "../components/ui/PageHeader";
import WorkspaceState from "../components/ui/WorkspaceState";
import type { FormDetails } from "../types/adminTypes";

export default function CreateFormVersionPage() {
  const { formId } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState<FormDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    async function loadForm() {
      if (!formId) {
        setLoadError("Form ID was not found in the URL.");
        setLoading(false);
        return;
      }

      try {
        const data = (await getFormById(formId)) as FormDetails;
        setForm(data);
      } catch (err) {
        if (err instanceof Error) {
          setLoadError(err.message);
        } else {
          setLoadError("Failed to load form.");
        }
      } finally {
        setLoading(false);
      }
    }

    loadForm();
  }, [formId]);

  async function handleCreateVersion(payload: FormDefinitionPayload) {
    if (!formId) {
      setSaveError("Form ID was not found.");
      return;
    }

    setSaveError("");

    try {
      const created = (await createFormVersion(
        formId,
        payload
      )) as FormDetails;

      navigate(`/forms/${created.formId}`);
    } catch (err) {
      if (err instanceof Error) {
        setSaveError(err.message);
      } else {
        setSaveError("Failed to create new version.");
      }
    }
  }

  if (loading) {
    return (
      <WorkspaceState
        kind="loading"
        title="Loading form"
        message="Retrieving the current form before preparing its next version."
      />
    );
  }

  if (loadError) {
    return (
      <WorkspaceState
        kind="error"
        title="Could not prepare a new version"
        message={loadError}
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
        title="Form not found"
        message="The source form for this new version is not available in this tenant workspace."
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

  return (
    <div>
      <div className="mb-6">
        <Link
          to={`/forms/${form.formId}`}
          className="text-blue-700 hover:underline"
        >
          ← Back to Form Details
        </Link>
      </div>

      <PageHeader
        title="Create New Form Version"
        description={`Current version is ${form.version}. The backend will create the next version automatically.`}
      />

      {saveError && (
        <div
          className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800"
          role="alert"
        >
          {saveError}
        </div>
      )}

      <div
        className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900"
        role="note"
      >
        This creates a new version. Old submissions will still use their old
        form version.
      </div>

      <FormDesigner
        initialFormId={form.formId}
        initialTitle={form.title}
        initialVersion={form.version + 1}
        initialFields={form.fields}
        lockFormId
        lockVersion
        submitLabel="Create New Version"
        onSubmit={handleCreateVersion}
      />
    </div>
  );
}
