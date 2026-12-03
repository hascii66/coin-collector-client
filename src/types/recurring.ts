import type { TransactionType } from './transaction';

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface RecurringRuleDTO {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  category_id: string;
  note: string;
  frequency: RecurringFrequency;
  interval_count: number;
  day_of_month: number | null;
  start_date: string;
  end_date: string | null;
  next_run_date: string;
  generated_transaction_id: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface UpsertRecurringRequestDTO {
  type: TransactionType;
  amount: number;
  category_id: string;
  note: string;
  frequency: RecurringFrequency;
  interval_count: number;
  day_of_month?: number | null;
  start_date: string;
  end_date?: string | null;
}

export interface SalaryPresetRequestDTO {
  amount: number;
  day_of_month: number;
  start_date?: string;
  note?: string;
  language?: 'en' | 'th';
}

export interface SalaryPresetResponseDTO {
  rule: RecurringRuleDTO;
  created: boolean;
}
