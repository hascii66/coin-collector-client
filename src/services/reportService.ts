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
  daily(date: string): Promise<DailySummaryDTO> {
    const params = new URLSearchParams({ date });
    return apiRequest<DailySummaryDTO>(
      `/api/v1/reports/daily?${params.toString()}`,
    );
  },

  monthly(month: string, firstDay: number): Promise<MonthlySummaryDTO> {
    const params = new URLSearchParams({ month, first_day: String(firstDay) });
    return apiRequest<MonthlySummaryDTO>(
      `/api/v1/reports/monthly?${params.toString()}`,
    );
  },

  yearly(year: number): Promise<YearlySummaryDTO> {
    const params = new URLSearchParams({ year: String(year) });
    return apiRequest<YearlySummaryDTO>(
      `/api/v1/reports/yearly?${params.toString()}`,
    );
  },

  comparison(
    mode: ComparisonMode,
    period: string,
    firstDay: number,
    compare: ComparisonKind,
  ): Promise<ComparisonReportDTO> {
    const params = new URLSearchParams({
      mode,
      period,
      first_day: String(firstDay),
      compare,
    });
    return apiRequest<ComparisonReportDTO>(
      `/api/v1/reports/comparison?${params.toString()}`,
    );
  },
};
