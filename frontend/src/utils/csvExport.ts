/**
 * CSV export utility using FileSaver.
 */

import { saveAs } from 'file-saver';

export function downloadBlob(blob: Blob, filename: string): void {
  saveAs(blob, filename);
}

export function exportToCsv(data: Record<string, unknown>[], filename: string): void {
  if (data.length === 0) return;

  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map((row) =>
      headers.map((h) => {
        const val = row[h];
        const str = val === null || val === undefined ? '' : String(val);
        // Escape quotes
        return `"${str.replace(/"/g, '""')}"`;
      }).join(',')
    ),
  ];

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  saveAs(blob, filename);
}
