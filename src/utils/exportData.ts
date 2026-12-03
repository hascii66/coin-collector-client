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
  const header = 'id,date,type,category,currency,original_amount,exchange_rate,base_amount,amount,note';
  const lines = rows.map((r) => {
    const baseAmt = r.base_amount && r.base_amount > 0 ? r.base_amount : r.amount;
    const origAmt = r.original_amount && r.original_amount > 0 ? r.original_amount : baseAmt;
    const rate = r.exchange_rate && r.exchange_rate > 0 ? r.exchange_rate : 1;
    return [
      escapeCSVField(r.id),
      escapeCSVField(r.date),
      escapeCSVField(r.type),
      escapeCSVField(r.category),
      escapeCSVField(r.currency ?? ''),
      escapeCSVField(origAmt),
      escapeCSVField(rate),
      escapeCSVField(baseAmt),
      escapeCSVField(r.amount),
      escapeCSVField(r.note),
    ].join(',');
  });
  return [header, ...lines].join('\r\n');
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
