import type { UpsertTransactionRequestDTO, TransactionType } from '../types/transaction';
import type { UpsertCategoryRequestDTO } from '../types/category';

export function mapTransactionToUpsertDTO(input: {
  type: TransactionType;
  amount: number;
  category: string;
  date: string;
  note?: string;
}): UpsertTransactionRequestDTO {
  return {
    type: input.type,
    amount: Number(input.amount),
    category: input.category.trim(),
    date: input.date.trim(),
    note: (input.note ?? '').trim(),
  };
}

export function mapCategoryToUpsertDTO(input: {
  name: string;
  type: TransactionType;
  icon?: string;
}): UpsertCategoryRequestDTO {
  return {
    name: input.name.trim(),
    type: input.type,
    icon: (input.icon ?? '').trim(),
  };
}

export function normalizeApiBaseUrl(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) return 'http://localhost:8787';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const scheme = /^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(trimmed) ? 'http://' : 'https://';
  return `${scheme}${trimmed}`;
}
