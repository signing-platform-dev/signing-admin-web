import type { AnswerDisplayRow, FormField } from "../types/adminTypes";

// This safely converts the saved answersJson string into a JavaScript object.
// If the JSON is broken, we return an empty object instead of crashing the page.
export function parseAnswersJson(answersJson: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(answersJson);

    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {};
    }

    return parsed as Record<string, unknown>;
  } catch {
    return {};
  }
}

// This function turns code-style values into nice display text.
export function formatAnswerValue(value: unknown, fieldType: string): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  // Our Android app may currently send a placeholder for signature fields.
  // The admin should not see ugly technical placeholder text.
  if (fieldType === "signature") {
    return "Signature captured";
  }

  // Format true/false values nicely.
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  // Format arrays nicely.
  if (Array.isArray(value)) {
    return value.join(", ");
  }

  // Format objects as JSON text.
  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  const textValue = String(value);

  // If the field is a date and looks like YYYY-MM-DD, show it clearly.
  if (fieldType === "date" && /^\d{4}-\d{2}-\d{2}$/.test(textValue)) {
    const date = new Date(`${textValue}T00:00:00`);

    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "2-digit",
      }).format(date);
    }
  }

  return textValue;
}

// This formats a backend datetime for table display.
export function formatDateTime(dateText: string): string {
  const date = new Date(dateText);

  if (Number.isNaN(date.getTime())) {
    return dateText;
  }

  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// This is used for search.
// It makes search case-insensitive and removes extra spaces.
export function normalizeSearchText(value: string): string {
  return value.trim().toLowerCase();
}

// This matches saved answers to the original form fields.
// Example:
// answer key: patientName
// form field label: Patient Name
// result shown to admin: Patient Name
export function buildAnswerDisplayRows(
  answersJson: string,
  formFields: FormField[]
): AnswerDisplayRow[] {
  const answers = parseAnswersJson(answersJson);

  // Map makes it fast to find a field by its ID.
  const fieldMap = new Map<string, FormField>();

  for (const field of formFields) {
    fieldMap.set(field.id, field);
  }

  return Object.entries(answers).map(([fieldId, value]) => {
    const matchingField = fieldMap.get(fieldId);

    const fieldType = matchingField?.type ?? "unknown";

    return {
      fieldId,
      label: matchingField?.label ?? fieldId,
      type: fieldType,
      valueText: formatAnswerValue(value, fieldType),
      isUnknownField: matchingField === undefined,
    };
  });
}

// Returns Tailwind classes for signing job status badges.
// This keeps badge styling consistent across Dashboard and Signing Jobs pages.
export function getStatusBadgeClass(status: string): string {
  if (status === "Pending") {
    return "bg-amber-100 text-amber-800";
  }

  if (status === "InProgress") {
    return "bg-blue-100 text-blue-800";
  }

  if (status === "Completed") {
    return "bg-green-100 text-green-800";
  }

  if (status === "Failed") {
    return "bg-red-100 text-red-800";
  }

  return "bg-gray-100 text-gray-800";
}

export function formatStatusText(status: string): string {
  if (status === "InProgress") {
    return "In Progress";
  }

  return status;
}