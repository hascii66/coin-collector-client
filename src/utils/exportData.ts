import type { TransactionDTO } from '../types/transaction';

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function escapeCSVField(value: string | number): string {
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

export function transactionsToCSV(rows: TransactionDTO[]): string {
  const header = 'id,date,type,category,amount,note';
  const lines = rows.map((r) =>
    [
      escapeCSVField(r.id),
      escapeCSVField(r.date),
      escapeCSVField(r.type),
      escapeCSVField(r.category),
      escapeCSVField(r.amount),
      escapeCSVField(r.note),
    ].join(',')
  );
  return [header, ...lines].join('\r\n');
}

export function transactionsToJSON(rows: TransactionDTO[]): string {
  return JSON.stringify(rows, null, 2);
}
