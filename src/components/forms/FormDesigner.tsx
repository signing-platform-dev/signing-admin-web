import { useMemo, useState, type ChangeEvent } from "react";
import type { FieldType, FormField } from "../../types/adminTypes";

export type FormDefinitionPayload = {
  formId: string;
  title: string;
  version: number;
  fields: FormField[];
};

type DesignerField = {
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string[];
};

type FormDesignerProps = {
  initialFormId?: string;
  initialTitle?: string;
  initialVersion?: number;
  initialFields?: FormField[];

  lockFormId?: boolean;
  lockVersion?: boolean;
  allowJsonImport?: boolean;

  submitLabel: string;
  onSubmit: (payload: FormDefinitionPayload) => Promise<void>;
};

const fieldTypes: FieldType[] = [
  "text",
  "number",
  "date",
  "multiline",
  "select",
  "signature",
];

function createEmptyField(): DesignerField {
  return {
    id: "",
    label: "",
    type: "text",
    required: false,
    options: [],
  };
}

function toDesignerField(field: FormField): DesignerField {
  return {
    id: field.id,
    label: field.label,
    type: field.type as FieldType,
    required: field.required,
    options: field.options ?? [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseImportedForm(value: unknown): FormDefinitionPayload {
  if (!isRecord(value)) {
    throw new Error("The JSON file must contain a form object.");
  }

  const { formId, title, version, fields } = value;

  if (typeof formId !== "string" || !formId.trim()) {
    throw new Error("The imported JSON needs a valid formId.");
  }

  if (typeof title !== "string" || !title.trim()) {
    throw new Error("The imported JSON needs a valid title.");
  }

  if (typeof version !== "number" || !Number.isFinite(version) || version < 1) {
    throw new Error("The imported JSON needs a version of 1 or higher.");
  }

  if (!Array.isArray(fields) || fields.length === 0) {
    throw new Error("The imported JSON needs at least one field.");
  }

  const importedFields: FormField[] = fields.map((field, index) => {
    if (!isRecord(field)) {
      throw new Error(`Field ${index + 1} is not a valid field object.`);
    }

    const { id, label, type, required, options } = field;

    if (typeof id !== "string") {
      throw new Error(`Field ${index + 1} needs a valid id.`);
    }

    if (typeof label !== "string") {
      throw new Error(`Field ${index + 1} needs a valid label.`);
    }

    if (typeof type !== "string" || !fieldTypes.includes(type as FieldType)) {
      throw new Error(
        `Field ${index + 1} has an unsupported type. Supported types: ${fieldTypes.join(
          ", ",
        )}.`,
      );
    }

    if (typeof required !== "boolean") {
      throw new Error(`Field ${index + 1} needs required to be true or false.`);
    }

    if (
      options !== undefined &&
      (!Array.isArray(options) ||
        options.some((option) => typeof option !== "string"))
    ) {
      throw new Error(`Field ${index + 1} has invalid options.`);
    }

    return {
      id,
      label,
      type: type as FieldType,
      required,
      options: type === "select" ? ((options as string[] | undefined) ?? []) : [],
    };
  });

  return {
    formId,
    title,
    version,
    fields: importedFields,
  };
}

function FieldPreview({ field }: { field: DesignerField }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <label className="font-semibold text-slate-800">
          {field.label || "Untitled field"}

          {field.required && <span className="ml-1 text-red-600">*</span>}
        </label>

        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">
          {field.type}
        </span>
      </div>

      {field.type === "text" && (
        <input
          disabled
          placeholder="Text answer"
          className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2"
        />
      )}

      {field.type === "number" && (
        <input
          disabled
          placeholder="Number answer"
          className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2"
        />
      )}

      {field.type === "date" && (
        <input
          disabled
          type="date"
          className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2"
        />
      )}

      {field.type === "multiline" && (
        <textarea
          disabled
          placeholder="Long answer"
          className="h-24 w-full rounded-lg border border-slate-300 bg-slate-50 p-2"
        />
      )}

      {field.type === "select" && (
        <select
          disabled
          className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2"
        >
          <option>Select an option</option>

          {field.options.map((option, index) => (
            <option key={`${option}-${index}`}>{option}</option>
          ))}
        </select>
      )}

      {field.type === "signature" && (
        <div className="flex h-28 items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
          Signature capture box
        </div>
      )}
    </div>
  );
}

export default function FormDesigner({
  initialFormId = "",
  initialTitle = "",
  initialVersion = 1,
  initialFields = [],
  lockFormId = false,
  lockVersion = false,
  allowJsonImport = false,
  submitLabel,
  onSubmit,
}: FormDesignerProps) {
  const [formId, setFormId] = useState(initialFormId);
  const [title, setTitle] = useState(initialTitle);
  const [version, setVersion] = useState(initialVersion);

  const [fields, setFields] = useState<DesignerField[]>(
    initialFields.length > 0
      ? initialFields.map(toDesignerField)
      : [createEmptyField()],
  );

  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [importNotice, setImportNotice] = useState("");

  const previewFields = useMemo(() => fields, [fields]);

  function addField() {
    setFields([...fields, createEmptyField()]);
  }

  function removeField(indexToRemove: number) {
    setFields(fields.filter((_, index) => index !== indexToRemove));
  }

  function duplicateField(indexToDuplicate: number) {
    const original = fields[indexToDuplicate];

    const copiedField: DesignerField = {
      ...original,
      id: original.id ? `${original.id}Copy` : "",
      label: original.label ? `${original.label} Copy` : "",
      options: [...original.options],
    };

    setFields([
      ...fields.slice(0, indexToDuplicate + 1),
      copiedField,
      ...fields.slice(indexToDuplicate + 1),
    ]);
  }

  function moveFieldUp(indexToMove: number) {
    if (indexToMove === 0) {
      return;
    }

    const updatedFields = [...fields];
    const previous = updatedFields[indexToMove - 1];

    updatedFields[indexToMove - 1] = updatedFields[indexToMove];
    updatedFields[indexToMove] = previous;

    setFields(updatedFields);
  }

  function moveFieldDown(indexToMove: number) {
    if (indexToMove === fields.length - 1) {
      return;
    }

    const updatedFields = [...fields];
    const next = updatedFields[indexToMove + 1];

    updatedFields[indexToMove + 1] = updatedFields[indexToMove];
    updatedFields[indexToMove] = next;

    setFields(updatedFields);
  }

  function updateField(
    indexToUpdate: number,
    propertyName: keyof DesignerField,
    newValue: string | boolean | string[],
  ) {
    setFields(
      fields.map((field, index) => {
        if (index !== indexToUpdate) {
          return field;
        }

        const updatedField = {
          ...field,
          [propertyName]: newValue,
        };

        if (propertyName === "type" && newValue !== "select") {
          updatedField.options = [];
        }

        return updatedField;
      }),
    );
  }

  function addOption(fieldIndex: number) {
    const field = fields[fieldIndex];
    updateField(fieldIndex, "options", [...field.options, ""]);
  }

  function updateOption(
    fieldIndex: number,
    optionIndex: number,
    newValue: string,
  ) {
    const field = fields[fieldIndex];

    const updatedOptions = field.options.map((option, index) =>
      index === optionIndex ? newValue : option,
    );

    updateField(fieldIndex, "options", updatedOptions);
  }

  function removeOption(fieldIndex: number, optionIndex: number) {
    const field = fields[fieldIndex];

    updateField(
      fieldIndex,
      "options",
      field.options.filter((_, index) => index !== optionIndex),
    );
  }

  async function handleJsonImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    setErrors([]);
    setImportNotice("");

    try {
      const rawJson = await file.text();
      const importedForm = parseImportedForm(JSON.parse(rawJson) as unknown);

      if (!lockFormId) {
        setFormId(importedForm.formId);
      }

      setTitle(importedForm.title);

      if (!lockVersion) {
        setVersion(importedForm.version);
      }

      setFields(importedForm.fields.map(toDesignerField));
      setImportNotice(`Imported ${file.name}. You can edit the form before saving.`);
    } catch (error) {
      setErrors([
        error instanceof Error
          ? error.message
          : "The selected file could not be imported.",
      ]);
    }
  }

  function validateForm(): string[] {
    const validationErrors: string[] = [];

    if (!formId.trim()) {
      validationErrors.push("Form ID is required.");
    }

    if (formId.includes(" ")) {
      validationErrors.push("Form ID should not contain spaces.");
    }

    if (!title.trim()) {
      validationErrors.push("Form title is required.");
    }

    if (version < 1) {
      validationErrors.push("Version must be 1 or higher.");
    }

    if (fields.length === 0) {
      validationErrors.push("At least one field is required.");
    }

    const fieldIds = new Set<string>();

    fields.forEach((field, index) => {
      const fieldNumber = index + 1;
      const trimmedId = field.id.trim();

      if (!trimmedId) {
        validationErrors.push(`Field ${fieldNumber} needs a Field ID.`);
      }

      if (trimmedId.includes(" ")) {
        validationErrors.push(
          `Field ${fieldNumber} Field ID should not contain spaces.`,
        );
      }

      if (trimmedId && fieldIds.has(trimmedId)) {
        validationErrors.push(`Field ID '${trimmedId}' is duplicated.`);
      }

      if (trimmedId) {
        fieldIds.add(trimmedId);
      }

      if (!field.label.trim()) {
        validationErrors.push(`Field ${fieldNumber} needs a label.`);
      }

      if (field.type === "select") {
        const validOptions = field.options
          .map((option) => option.trim())
          .filter((option) => option.length > 0);

        if (validOptions.length === 0) {
          validationErrors.push(
            `Field ${fieldNumber} is a select field, so it needs at least one option.`,
          );
        }
      }
    });

    return validationErrors;
  }

  async function handleSubmit() {
    const validationErrors = validateForm();

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors([]);
    setSubmitting(true);

    const payload: FormDefinitionPayload = {
      formId: formId.trim(),
      title: title.trim(),
      version,
      fields: fields.map((field) => ({
        id: field.id.trim(),
        label: field.label.trim(),
        type: field.type,
        required: field.required,
        options:
          field.type === "select"
            ? field.options
                .map((option) => option.trim())
                .filter((option) => option.length > 0)
            : [],
      })),
    };

    try {
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  }

  const generatedJson = {
    formId,
    title,
    version,
    fields,
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 xl:items-start">
      <div className="space-y-6">
        {errors.length > 0 && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
            <p className="font-bold">Please fix these problems:</p>

            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-lg font-bold">Form Details</h3>
              <p className="mt-1 text-sm text-slate-500">
                Set the form identity, then build or import its fields.
              </p>
            </div>

            {allowJsonImport && (
              <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50">
                Import JSON
                <input
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={handleJsonImport}
                />
              </label>
            )}
          </div>

          {importNotice && (
            <div
              className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
              role="status"
            >
              {importNotice}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold">Form ID</label>
              <input
                className="w-full rounded-lg border border-slate-300 p-2 disabled:bg-slate-100"
                value={formId}
                disabled={lockFormId}
                onChange={(event) => setFormId(event.target.value)}
                placeholder="medical-intake"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold">Title</label>
              <input
                className="w-full rounded-lg border border-slate-300 p-2"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Medical Intake Form"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold">Version</label>
              <input
                className="w-full rounded-lg border border-slate-300 p-2 disabled:bg-slate-100"
                type="number"
                value={version}
                disabled={lockVersion}
                onChange={(event) => setVersion(Number(event.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold">Fields</h3>
              <p className="mt-1 text-sm text-slate-500">
                Add only the fields the signer needs to complete.
              </p>
            </div>

            <button
              type="button"
              onClick={addField}
              className="shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Add Field
            </button>
          </div>

          <div className="space-y-4">
            {fields.map((field, fieldIndex) => (
              <div
                key={fieldIndex}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <h4 className="font-bold">Field {fieldIndex + 1}</h4>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => moveFieldUp(fieldIndex)}
                      disabled={fieldIndex === 0}
                      className="rounded-lg border border-slate-300 px-3 py-1 text-sm disabled:opacity-40"
                    >
                      Up
                    </button>

                    <button
                      type="button"
                      onClick={() => moveFieldDown(fieldIndex)}
                      disabled={fieldIndex === fields.length - 1}
                      className="rounded-lg border border-slate-300 px-3 py-1 text-sm disabled:opacity-40"
                    >
                      Down
                    </button>

                    <button
                      type="button"
                      onClick={() => duplicateField(fieldIndex)}
                      className="rounded-lg border border-slate-300 px-3 py-1 text-sm"
                    >
                      Duplicate
                    </button>

                    <button
                      type="button"
                      onClick={() => removeField(fieldIndex)}
                      disabled={fields.length === 1}
                      className="rounded-lg border border-red-300 px-3 py-1 text-sm text-red-700 disabled:opacity-40"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold">Field ID</label>
                    <input
                      className="w-full rounded-lg border border-slate-300 p-2"
                      value={field.id}
                      onChange={(event) =>
                        updateField(fieldIndex, "id", event.target.value)
                      }
                      placeholder="patientName"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold">Label</label>
                    <input
                      className="w-full rounded-lg border border-slate-300 p-2"
                      value={field.label}
                      onChange={(event) =>
                        updateField(fieldIndex, "label", event.target.value)
                      }
                      placeholder="Patient Name"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold">Type</label>
                    <select
                      className="w-full rounded-lg border border-slate-300 p-2"
                      value={field.type}
                      onChange={(event) =>
                        updateField(
                          fieldIndex,
                          "type",
                          event.target.value as FieldType,
                        )
                      }
                    >
                      {fieldTypes.map((fieldType) => (
                        <option key={fieldType} value={fieldType}>
                          {fieldType}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold">Required</label>
                    <select
                      className="w-full rounded-lg border border-slate-300 p-2"
                      value={field.required ? "true" : "false"}
                      onChange={(event) =>
                        updateField(
                          fieldIndex,
                          "required",
                          event.target.value === "true",
                        )
                      }
                    >
                      <option value="true">Required</option>
                      <option value="false">Not Required</option>
                    </select>
                  </div>
                </div>

                {field.type === "select" && (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-semibold">Dropdown Options</p>

                      <button
                        type="button"
                        onClick={() => addOption(fieldIndex)}
                        className="rounded-lg bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
                      >
                        Add Option
                      </button>
                    </div>

                    {field.options.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No options yet. Add at least one option.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {field.options.map((option, optionIndex) => (
                          <div
                            key={optionIndex}
                            className="flex items-center gap-2"
                          >
                            <input
                              className="w-full rounded-lg border border-slate-300 p-2"
                              value={option}
                              onChange={(event) =>
                                updateOption(
                                  fieldIndex,
                                  optionIndex,
                                  event.target.value,
                                )
                              }
                              placeholder={`Option ${optionIndex + 1}`}
                            />

                            <button
                              type="button"
                              onClick={() =>
                                removeOption(fieldIndex, optionIndex)
                              }
                              className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="mt-6 rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Saving..." : submitLabel}
          </button>
        </div>
      </div>

      <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold">Live Form Preview</h3>
              <p className="mt-1 text-sm text-slate-500">
                This is how the form fields will read to the signer.
              </p>
            </div>

            <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {previewFields.length} {previewFields.length === 1 ? "field" : "fields"}
            </span>
          </div>

          <div className="space-y-4">
            {previewFields.map((field, index) => (
              <FieldPreview key={index} field={field} />
            ))}
          </div>
        </div>

        <details className="group rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-700">
            <span>Generated JSON</span>
            <span className="text-xs font-medium text-slate-500 group-open:hidden">
              View
            </span>
            <span className="hidden text-xs font-medium text-slate-500 group-open:inline">
              Hide
            </span>
          </summary>

          <pre className="mt-4 max-h-[360px] overflow-auto rounded-lg bg-slate-900 p-4 text-sm text-slate-100">
            {JSON.stringify(generatedJson, null, 2)}
          </pre>
        </details>
      </div>
    </div>
  );
}
