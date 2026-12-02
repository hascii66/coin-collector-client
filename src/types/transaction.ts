export type TransactionType = 'income' | 'expense';

export interface TransactionDTO {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  note: string;
  created_at?: string;
  updated_at?: string;
}

export interface UpsertTransactionRequestDTO {
  type: TransactionType;
  amount: number;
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
}
