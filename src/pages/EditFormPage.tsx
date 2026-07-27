import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { getFormById, updateForm } from "../api/apiClient";
import FormDesigner, {
  type FormDefinitionPayload,
} from "../components/forms/FormDesigner";
import PageHeader from "../components/ui/PageHeader";
import type { FormDetails } from "../types/adminTypes";

export default function EditFormPage() {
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

  async function handleSave(payload: FormDefinitionPayload) {
    if (!formId) {
      setSaveError("Form ID was not found.");
      return;
    }

    setSaveError("");

    try {
      await updateForm(formId, payload);
      navigate(`/forms/${formId}`);
    } catch (err) {
      if (err instanceof Error) {
        setSaveError(err.message);
      } else {
        setSaveError("Failed to update form.");
      }
    }
  }

  if (loading) {
    return <p>Loading form...</p>;
  }

  if (loadError) {
    return <p className="text-red-600">{loadError}</p>;
  }

  if (!form) {
    return <p>Form not found.</p>;
  }

  return (
    <div>
      <div className="mb-6">
        <Link to={`/forms/${form.formId}`} className="text-blue-600 hover:underline">
          ← Back to Form Details
        </Link>
      </div>

      <PageHeader
        title="Edit Current Form Version"
        description="This edits the current active version. For production history, prefer creating a new version."
      />

      {saveError && (
        <div className="mb-4 rounded-lg bg-red-100 p-3 text-red-800">
          {saveError}
        </div>
      )}

      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
        Warning: editing a live form can affect future submissions. For serious
        production use, create a new version instead.
      </div>

      <FormDesigner
        initialFormId={form.formId}
        initialTitle={form.title}
        initialVersion={form.version}
        initialFields={form.fields}
        lockFormId
        lockVersion
        submitLabel="Save Current Version"
        onSubmit={handleSave}
      />
    </div>
  );
}