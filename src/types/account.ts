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
  balance_native?: number;
  balance_base?: number;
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

export type AccountDisplayMode = "native" | "base";

export interface AccountBalanceDTO {
  account_id: string;
  currency: string;
  base_currency: string;
  display: AccountDisplayMode;
  amount: number;
  balance_native: number;
  balance_base: number;
  as_of_date?: string;
}

export interface AccountTransactionsSummaryDTO {
  native_total_income: number;
  native_total_expense: number;
  native_balance: number;
  base_total_income: number;
  base_total_expense: number;
  base_balance: number;
}

export interface AccountTransactionsResponseDTO {
  items: import("./transaction").TransactionDTO[];
  total_count: number;
  limit: number;
  offset: number;
  currency?: string;
  base_currency?: string;
  summary?: AccountTransactionsSummaryDTO;
}
