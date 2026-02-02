import { format } from "date-fns";

/**
 * Generic CSV export utility
 * @param headers - Array of column headers
 * @param rows - Array of row data (each row is an array of cell values)
 * @param filename - Base filename (without extension)
 */
export function exportToCSV(
  headers: string[],
  rows: (string | number | null | undefined)[][],
  filename: string
): void {
  // Escape and format cell values
  const formatCell = (value: string | number | null | undefined): string => {
    if (value === null || value === undefined) return "";
    const str = String(value);
    // Escape quotes and wrap in quotes if contains comma, quote, or newline
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerRow = headers.map(formatCell).join(",");
  const dataRows = rows.map(row => row.map(formatCell).join(","));
  const csv = [headerRow, ...dataRows].join("\n");
  
  // Create and trigger download
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}-${format(new Date(), "yyyy-MM-dd")}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Format currency for export
 */
export function formatCurrencyForExport(amount: number): string {
  return amount.toFixed(2);
}

/**
 * Format date for export
 */
export function formatDateForExport(date: string | Date): string {
  return format(new Date(date), "yyyy-MM-dd HH:mm:ss");
}
