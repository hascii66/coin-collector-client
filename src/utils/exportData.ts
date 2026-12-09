import type { TransactionDTO } from '../types/transaction';

export type ExportFormat = 'csv' | 'json';

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function escapeCSVField(value: string | number): string {
  let str = String(value ?? '');
  // Neutralize spreadsheet formula injection (CSV injection) before RFC-4180 quoting.
  if (FORMULA_PREFIX.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatCSVTable(
  headers: readonly string[],
  rows: readonly (readonly (string | number)[])[]
): string {
  const headerLine = headers.map((h) => escapeCSVField(h)).join(',');
  const lines = rows.map((row) => row.map((cell) => escapeCSVField(cell)).join(','));
  return [headerLine, ...lines].join('\r\n');
}

export function resolveExportMimeType(format: ExportFormat): string {
  return format === 'json'
    ? 'application/json;charset=utf-8'
    : 'text/csv;charset=utf-8';
}

export function buildTripExportFilename(
  tripId: string,
  format: ExportFormat,
  dateISO?: string
): string {
  const d =
    dateISO ??
    (() => {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    })();
  const safeId = tripId.trim().replace(/[^a-zA-Z0-9_-]/g, '-') || 'trip';
  return `trip-${safeId}-${d}.${format}`;
}

export function parseDownloadFilename(contentDisposition: string | null): string | null {
  if (!contentDisposition) return null;
  const quoted = /filename="([^"]+)"/i.exec(contentDisposition);
  if (quoted?.[1]) return quoted[1];
  const bare = /filename=([^;\s]+)/i.exec(contentDisposition);
  return bare?.[1] ?? null;
}

const TXN_CSV_HEADERS = [
  'id',
  'date',
  'type',
  'category',
  'currency',
  'original_amount',
  'exchange_rate',
  'base_amount',
  'amount',
  'note',
] as const;

export function transactionsToCSV(rows: TransactionDTO[]): string {
  return formatCSVTable(
    TXN_CSV_HEADERS,
    rows.map((r) => {
      const baseAmt = r.base_amount && r.base_amount > 0 ? r.base_amount : r.amount;
      const origAmt = r.original_amount && r.original_amount > 0 ? r.original_amount : baseAmt;
      const rate = r.exchange_rate && r.exchange_rate > 0 ? r.exchange_rate : 1;
      return [
        r.id,
        r.date,
        r.type,
        r.category,
        r.currency ?? '',
        origAmt,
        rate,
        baseAmt,
        r.amount,
        r.note,
      ];
    })
  );
}

export function transactionsToJSON(rows: TransactionDTO[]): string {
  const normalized = rows.map((r) => {
    const baseAmt = r.base_amount && r.base_amount > 0 ? r.base_amount : r.amount;
    const origAmt = r.original_amount && r.original_amount > 0 ? r.original_amount : baseAmt;
    const rate = r.exchange_rate && r.exchange_rate > 0 ? r.exchange_rate : 1;
    return {
      ...r,
      currency: r.currency ?? '',
      original_amount: origAmt,
      exchange_rate: rate,
      base_amount: baseAmt,
    };
  });
  return JSON.stringify(normalized, null, 2);
}
