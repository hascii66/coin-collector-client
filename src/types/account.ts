export type AccountKind = "cash" | "bank" | "credit_card" | "ewallet" | "other";

export const ACCOUNT_KINDS: AccountKind[] = [
  "cash",
  "bank",
  "credit_card",
  "ewallet",
  "other",
];

export interface AccountDTO {
  id: string;
  user_id: string;
  name: string;
  kind: AccountKind;
  currency: string;
  opening_balance: number;
  balance: number;
  is_default: boolean;
  is_archived: boolean;
  color: string;
  created_at?: string;
  updated_at?: string;
}

export interface UpsertAccountRequestDTO {
  name: string;
  kind: AccountKind;
  currency?: string;
  opening_balance?: number;
  is_default?: boolean;
  color?: string;
}
