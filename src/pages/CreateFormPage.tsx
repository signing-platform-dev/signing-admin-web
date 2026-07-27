import { useState } from "react";
import { useNavigate } from "react-router";
import { createForm } from "../api/apiClient";
import FormDesigner, {
  type FormDefinitionPayload,
} from "../components/forms/FormDesigner";
import PageHeader from "../components/ui/PageHeader";

export default function CreateFormPage() {
  const navigate = useNavigate();

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleCreateForm(payload: FormDefinitionPayload) {
    setMessage("");
    setError("");

    try {
      await createForm(payload);
      setMessage("Form created successfully.");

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
        description="Design a new form for the Android signing app."
      />

      {message && (
        <div className="mb-4 rounded-lg bg-green-100 p-3 text-green-800">
          {message}
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg bg-red-100 p-3 text-red-800">
          {error}
        </div>
      )}

      <FormDesigner
        initialVersion={1}
        submitLabel="Create Form"
        onSubmit={handleCreateForm}
      />
    </div>
  );
}