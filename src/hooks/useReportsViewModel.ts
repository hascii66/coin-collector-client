import { useCallback, useEffect, useState } from 'react';
import { reportService } from '../services/reportService';
import { getCurrentMonthKey, shiftMonthKey } from '../utils/dateRange';
import type { MonthlySummaryDTO, YearlySummaryDTO } from '../types/report';

export type ReportMode = 'monthly' | 'yearly';

export interface ReportsViewModel {
  mode: ReportMode;
  month: string;
  year: number;
  monthly: MonthlySummaryDTO | null;
  yearly: YearlySummaryDTO | null;
  loading: boolean;
  error: string | null;
  setMode: (mode: ReportMode) => void;
  prevPeriod: () => void;
  nextPeriod: () => void;
  refresh: () => Promise<void>;
}

export function useReportsViewModel(enabled: boolean, firstDayOfMonth: number): ReportsViewModel {
  const [mode, setMode] = useState<ReportMode>('monthly');
  const [month, setMonth] = useState<string>(() => getCurrentMonthKey());
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [monthly, setMonthly] = useState<MonthlySummaryDTO | null>(null);
  const [yearly, setYearly] = useState<YearlySummaryDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setMonthly(null);
      setYearly(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (mode === 'monthly') {
        setMonthly(await reportService.monthly(month, firstDayOfMonth));
      } else {
        setYearly(await reportService.yearly(year));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [enabled, mode, month, year, firstDayOfMonth]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const prevPeriod = useCallback(() => {
    if (mode === 'monthly') setMonth((m) => shiftMonthKey(m, -1));
    else setYear((y) => y - 1);
  }, [mode]);

  const nextPeriod = useCallback(() => {
    if (mode === 'monthly') setMonth((m) => shiftMonthKey(m, 1));
    else setYear((y) => y + 1);
  }, [mode]);

  return {
    mode,
    month,
    year,
    monthly,
    yearly,
    loading,
    error,
    setMode,
    prevPeriod,
    nextPeriod,
    refresh,
  };
}
