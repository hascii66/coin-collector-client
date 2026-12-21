import type { TransactionType } from "./transaction";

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

export interface SourceAppTotalDTO {
  source_app: string;
  count: number;
  income: number;
  expense: number;
  total: number;
}

export interface MonthlySummaryDTO {
  month: string;
  start_date: string;
  end_date: string;
  income: number;
  expense: number;
  balance: number;
  by_category: CategoryTotalDTO[];
  by_source_app?: SourceAppTotalDTO[];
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

export type ComparisonMode = "month" | "year";
export type ComparisonKind = "prev" | "yoy";

export interface ComparisonTotalsDTO {
  income: number;
  expense: number;
  net: number;
}

export interface ComparisonDeltaPctDTO {
  income: number | null;
  expense: number | null;
  net: number | null;
}

export interface ComparisonCategoryDTO {
  category_id: string;
  name: string;
  type: TransactionType;
  color: string;
  current: number;
  previous: number;
  delta: number;
  delta_pct: number | null;
}

export interface ComparisonReportDTO {
  mode: ComparisonMode;
  compare: ComparisonKind;
  period: string;
  comparison_period: string;
  start_date: string;
  end_date: string;
  comparison_start_date: string;
  comparison_end_date: string;
  current: ComparisonTotalsDTO;
  previous: ComparisonTotalsDTO;
  delta: ComparisonTotalsDTO;
  delta_pct: ComparisonDeltaPctDTO;
  categories: ComparisonCategoryDTO[];
}

export interface ComparisonTotalsDTO {
  income: number;
  expense: number;
  net: number;
}

export interface ComparisonDeltaPctDTO {
  income: number | null;
  expense: number | null;
  net: number | null;
}

export interface ComparisonCategoryDTO {
  category_id: string;
  name: string;
  type: TransactionType;
  color: string;
  current: number;
  previous: number;
  delta: number;
  delta_pct: number | null;
}

export interface ComparisonReportDTO {
  mode: ComparisonMode;
  compare: ComparisonKind;
  period: string;
  comparison_period: string;
  start_date: string;
  end_date: string;
  comparison_start_date: string;
  comparison_end_date: string;
  current: ComparisonTotalsDTO;
  previous: ComparisonTotalsDTO;
  delta: ComparisonTotalsDTO;
  delta_pct: ComparisonDeltaPctDTO;
  categories: ComparisonCategoryDTO[];
}
