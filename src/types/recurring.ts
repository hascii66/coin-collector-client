import type { TransactionType } from "./transaction";

export type RecurringFrequency = "daily" | "weekly" | "monthly" | "yearly";

export interface RecurringRuleDTO {
  id: string;
  user_id: string;
  account_id?: string | null;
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
  parent_rule_id?: string | null;
  split_from_date?: string | null;
  skipped_occurrences?: string[];
  snoozed_occurrences?: Record<string, string>;
  created_at?: string;
}

export type RecurringEditScope = "rule" | "this" | "this_and_future";

export interface RecurringRuleChanges {
  account_id?: string | null;
  type?: TransactionType;
  amount?: number;
  category_id?: string;
  note?: string;
  frequency?: RecurringFrequency;
  interval_count?: number;
  day_of_month?: number | null;
  start_date?: string;
  end_date?: string | null;
  clear_end_date?: boolean;
}

export interface EditRecurringScopeRequestDTO {
  scope: RecurringEditScope;
  occurrence_date?: string;
  changes: RecurringRuleChanges;
}

export interface EditRecurringScopeResponseDTO {
  id?: string;
  scope: RecurringEditScope;
  parent_rule_id: string;
  child_rule_id?: string | null;
  transaction_id?: string | null;
  occurrence_date?: string | null;
  rule?: RecurringRuleDTO;
  parent_rule?: RecurringRuleDTO;
  child_rule?: RecurringRuleDTO;
}

export interface RecurringFamilyOccurrenceDTO {
  rule_id: string;
  occurrence_date: string;
  effective_date: string;
  status: "materialized" | "projected";
  transaction_id?: string | null;
  type: TransactionType;
  amount: number;
  currency: string;
  base_amount: number;
  category_id: string;
  note: string;
}

export interface RecurringOccurrencesResponseDTO {
  root_rule_id: string;
  items: RecurringFamilyOccurrenceDTO[];
}

export interface RecurringListResponseDTO {
  items: RecurringRuleDTO[];
  pending_recurring_count: number;
}

export interface RecurringPreviewDTO {
  rule_id: string;
  projected_date: string;
  type: TransactionType;
  amount: number;
  currency: string;
  base_amount: number;
  category_id: string;
  note: string;
}

export interface PendingRecurringItemDTO {
  rule_id: string;
  occurrence_date: string;
  effective_date: string;
  type: TransactionType;
  amount: number;
  currency: string;
  base_amount: number;
  category_id: string;
  note: string;
  snoozed: boolean;
}

export interface PendingRecurringResponseDTO {
  pending_recurring_count: number;
  items: PendingRecurringItemDTO[];
}

export interface UpsertRecurringRequestDTO {
  account_id?: string | null;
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
  language?: "en" | "th";
}

export interface SalaryPresetResponseDTO {
  rule: RecurringRuleDTO;
  created: boolean;
}
