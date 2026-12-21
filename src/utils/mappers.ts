import type { SourceApp } from "../types/slip";
import type {
  UpsertTransactionRequestDTO,
  TransactionType,
} from "../types/transaction";
import type { UpsertCategoryRequestDTO } from "../types/category";

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function mapTransactionToUpsertDTO(input: {
  account_id?: string | null;
  type: TransactionType;
  amount: number;
  currency?: string;
  original_amount?: number;
  exchange_rate?: number;
  base_amount?: number;
  category: string;
  date: string;
  note?: string;
  source_app?: SourceApp | null;
  screenshot_group_id?: string | null;
  source_order_id?: string | null;
  is_group_order?: boolean;
}): UpsertTransactionRequestDTO {
  const original = Number(input.original_amount ?? input.amount);
  const rate = Number(input.exchange_rate ?? 1) || 1;
  const computedBase = round2(original * rate);
  const currency = (input.currency ?? "").trim().toUpperCase();
  const accountId = (input.account_id ?? "").trim();
  const sourceApp = (input.source_app ?? "").trim().toLowerCase() as
    | SourceApp
    | "";
  const groupId = (input.screenshot_group_id ?? "").trim();
  const orderId = (input.source_order_id ?? "").trim();

  return {
    ...(accountId ? { account_id: accountId } : {}),
    type: input.type,
    amount: computedBase,
    ...(currency ? { currency } : {}),
    original_amount: round2(original),
    exchange_rate: rate,
    base_amount: computedBase,
    category: input.category.trim(),
    date: input.date.trim(),
    note: (input.note ?? "").trim(),
    ...(sourceApp ? { source_app: sourceApp } : {}),
    ...(groupId ? { screenshot_group_id: groupId } : {}),
    ...(orderId ? { source_order_id: orderId } : {}),
    ...(input.is_group_order ? { is_group_order: true } : {}),
  };
}

export function mapCategoryToUpsertDTO(input: {
  name: string;
  type: TransactionType;
  icon?: string;
  color?: string;
}): UpsertCategoryRequestDTO {
  const color = (input.color ?? "").trim().toUpperCase();
  return {
    name: input.name.trim(),
    type: input.type,
    icon: (input.icon ?? "").trim(),
    ...(color ? { color } : {}),
  };
}

export function normalizeApiBaseUrl(raw: string | undefined): string {
  const trimmed = (raw ?? "").trim().replace(/\/+$/, "");
  if (!trimmed) return "http://localhost:8787";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const scheme = /^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(trimmed)
    ? "http://"
    : "https://";
  return `${scheme}${trimmed}`;
}
