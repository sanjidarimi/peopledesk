/**
 * RFC-4180-safe CSV cell escaping with formula-injection protection.
 * Prefixes values starting with =, +, -, @, tab, or CR with a single quote
 * so spreadsheet apps (Excel / Google Sheets) treat them strictly as text.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvContent(
  headers: (string | number)[],
  rows: (string | number | boolean | null | undefined)[][],
): string {
  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\r\n");
}

export function downloadCsv(
  filename: string,
  headers: (string | number)[],
  rows: (string | number | boolean | null | undefined)[][],
): void {
  const csvContent = buildCsvContent(headers, rows);
  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
