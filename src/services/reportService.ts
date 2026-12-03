import { apiRequest } from './apiClient';
import type { DailySummaryDTO, MonthlySummaryDTO, YearlySummaryDTO } from '../types/report';

export const reportService = {
  daily(date: string): Promise<DailySummaryDTO> {
    const params = new URLSearchParams({ date });
    return apiRequest<DailySummaryDTO>(`/api/v1/reports/daily?${params.toString()}`);
  },

  monthly(month: string, firstDay: number): Promise<MonthlySummaryDTO> {
    const params = new URLSearchParams({ month, first_day: String(firstDay) });
    return apiRequest<MonthlySummaryDTO>(`/api/v1/reports/monthly?${params.toString()}`);
  },

  yearly(year: number): Promise<YearlySummaryDTO> {
    const params = new URLSearchParams({ year: String(year) });
    return apiRequest<YearlySummaryDTO>(`/api/v1/reports/yearly?${params.toString()}`);
  },
};
