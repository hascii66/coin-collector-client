import type { ReceiptLineItem } from "../types/slip";

export const MAX_RECEIPT_NOTE_CHARS = 180;

export function formatReceiptQty(qty: number): string {
  if (!Number.isFinite(qty) || qty <= 0) return "1";
  const rounded = Math.round(qty * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

/**
 * Formats an optional receipt note: returns merchant alone unless includeItems is
 * explicitly enabled, and truncates long summaries with an ellipsis (`…`).
 */
export function buildReceiptNote(
  merchant: string,
  lineItems: ReceiptLineItem[] | undefined,
  includeItems: boolean,
  maxLen = MAX_RECEIPT_NOTE_CHARS,
): string {
  const base = merchant.trim();
  if (!includeItems || !lineItems || lineItems.length === 0) {
    return base;
  }
  const summary = lineItems
    .map(
      (item) =>
        `${item.name.trim()} ×${formatReceiptQty(item.qty > 0 ? item.qty : 1)}`,
    )
    .join(", ");
  const combined = base ? `${base}: ${summary}` : summary;
  if (combined.length <= maxLen) return combined;
  return `${combined.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}
