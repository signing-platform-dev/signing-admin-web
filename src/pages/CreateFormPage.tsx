import { useState } from "react";
import { useNavigate } from "react-router";
import { createForm } from "../api/apiClient";
import FormDesigner, {
  type FormDefinitionPayload,
} from "../components/forms/FormDesigner";
import PageHeader from "../components/ui/PageHeader";

export default function CreateFormPage() {
  const navigate = useNavigate();

  const [error, setError] = useState("");

  async function handleCreateForm(payload: FormDefinitionPayload) {
    setError("");

    try {
      await createForm(payload);
      navigate(`/forms/${payload.formId}`);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to create form.");
      }
    }
  }

  return (
    <div>
      <PageHeader
        title="Create Form"
        description="Design a new form definition for Android tablet workflows."
      />

      {error && (
        <div
          className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800"
          role="alert"
        >
          {error}
        </div>
      )}

      <FormDesigner
        initialVersion={1}
        allowJsonImport
        submitLabel="Create Form"
        onSubmit={handleCreateForm}
      />
    </div>
  );
}
