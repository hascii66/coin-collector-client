export type TransactionType = "income" | "expense";

export interface TransactionDTO {
  id: string;
  user_id: string;
  account_id?: string | null;
  type: TransactionType;
  amount: number;
  currency?: string;
  original_amount?: number;
  exchange_rate?: number;
  base_amount?: number;
  category: string;
  date: string; // YYYY-MM-DD
  note: string;
  trip_transaction_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface UpsertTransactionRequestDTO {
  account_id?: string | null;
  type: TransactionType;
  amount: number;
  currency?: string;
  original_amount?: number;
  exchange_rate?: number;
  base_amount?: number;
  category: string;
  date: string;
  note: string;
}

export interface TransactionTotalsDTO {
  income: number;
  expense: number;
  balance: number;
}

export interface TransactionListResponseDTO {
  start_date: string;
  end_date: string;
  items: TransactionDTO[];
  totals: TransactionTotalsDTO;
  pending_recurring_count?: number;
}

export interface TransactionSearchParamsDTO {
  account_id?: string;
  q?: string;
  from?: string;
  to?: string;
  type?: "" | TransactionType;
  min_amount?: number;
  max_amount?: number;
  category_id?: string;
  limit?: number;
  offset?: number;
}

export interface TransactionSearchResponseDTO {
  items: TransactionDTO[];
  total_count: number;
  limit: number;
  offset: number;
}
