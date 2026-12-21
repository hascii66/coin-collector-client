import { apiRequest } from "./apiClient";
import type {
  ComparisonKind,
  ComparisonMode,
  ComparisonReportDTO,
  DailySummaryDTO,
  MonthlySummaryDTO,
  YearlySummaryDTO,
} from "../types/report";

export const reportService = {
  daily(
    date: string,
    accountId?: string | null,
    sourceApp?: string | null,
  ): Promise<DailySummaryDTO> {
    const params = new URLSearchParams({ date });
    if (accountId && accountId !== "all") params.set("account_id", accountId);
    if (sourceApp && sourceApp !== "all") params.set("source_app", sourceApp);
    return apiRequest<DailySummaryDTO>(
      `/api/v1/reports/daily?${params.toString()}`,
    );
  },

  monthly(
    month: string,
    firstDay: number,
    accountId?: string | null,
    sourceApp?: string | null,
  ): Promise<MonthlySummaryDTO> {
    const params = new URLSearchParams({ month, first_day: String(firstDay) });
    if (accountId && accountId !== "all") params.set("account_id", accountId);
    if (sourceApp && sourceApp !== "all") params.set("source_app", sourceApp);
    return apiRequest<MonthlySummaryDTO>(
      `/api/v1/reports/monthly?${params.toString()}`,
    );
  },

  yearly(
    year: number,
    accountId?: string | null,
    sourceApp?: string | null,
  ): Promise<YearlySummaryDTO> {
    const params = new URLSearchParams({ year: String(year) });
    if (accountId && accountId !== "all") params.set("account_id", accountId);
    if (sourceApp && sourceApp !== "all") params.set("source_app", sourceApp);
    return apiRequest<YearlySummaryDTO>(
      `/api/v1/reports/yearly?${params.toString()}`,
    );
  },

  comparison(
    mode: ComparisonMode,
    period: string,
    firstDay: number,
    compare: ComparisonKind,
    accountId?: string | null,
  ): Promise<ComparisonReportDTO> {
    const params = new URLSearchParams({
      mode,
      period,
      first_day: String(firstDay),
      compare,
    });
    if (accountId && accountId !== "all") params.set("account_id", accountId);
    return apiRequest<ComparisonReportDTO>(
      `/api/v1/reports/comparison?${params.toString()}`,
    );
  },
};
