import type { TransactionType } from './transaction';

export interface CategoryTotalDTO {
  category: string;
  type: TransactionType;
  total: number;
}

export interface DailyReportItemDTO {
  id: string;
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

export interface DailySummaryDTO {
  date: string;
  income: number;
  expense: number;
  balance: number;
  by_category: CategoryTotalDTO[];
  items: DailyReportItemDTO[];
}

export interface MonthlySummaryDTO {
  month: string;
  start_date: string;
  end_date: string;
  income: number;
  expense: number;
  balance: number;
  by_category: CategoryTotalDTO[];
}

export interface MonthBucketDTO {
  month: string;
  income: number;
  expense: number;
  balance: number;
}

export interface YearlySummaryDTO {
  year: number;
  income: number;
  expense: number;
  balance: number;
  months: MonthBucketDTO[];
}
