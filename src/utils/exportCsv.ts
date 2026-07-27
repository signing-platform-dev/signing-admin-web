function escapeCsvValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  const text = String(value);

  if (text.includes(",") || text.includes('"') || text.includes("\n")) {
    return `"${text.replaceAll('"', '""')}"`;
  }

  return text;
}

export function exportRowsToCsv(
  fileName: string,
  rows: Record<string, unknown>[]
) {
  if (rows.length === 0) {
    return;
  }

  const headers = Object.keys(rows[0]);

  const csvLines = [
    headers.map(escapeCsvValue).join(","),
    ...rows.map((row) =>
      headers.map((header) => escapeCsvValue(row[header])).join(",")
    ),
  ];

  const csvContent = "\uFEFF" + csvLines.join("\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const temporaryUrl = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = temporaryUrl;
  link.download = fileName;
  link.click();

  URL.revokeObjectURL(temporaryUrl);
}