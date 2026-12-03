export type BudgetPeriod = 'monthly' | 'yearly';

export interface BudgetDTO {
  id: string;
  user_id: string;
  category_id: string | null;
  amount: number;
  period: BudgetPeriod;
  start_date: string;
  is_active: boolean;
  created_at?: string;
}

export interface BudgetStatusDTO {
  budget: BudgetDTO;
  category_name: string;
  category_icon: string;
  category_color?: string;
  spent: number;
  remaining: number;
  percentage: number;
}

export interface BudgetListResponseDTO {
  month: string;
  start_date: string;
  end_date: string;
  items: BudgetStatusDTO[];
}

export interface UpsertBudgetRequestDTO {
  category_id: string | null;
  amount: number;
  period: BudgetPeriod;
  start_date?: string;
}
