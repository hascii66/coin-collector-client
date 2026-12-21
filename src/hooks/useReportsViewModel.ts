import { useCallback, useEffect, useRef, useState } from 'react';
import { reportService } from '../services/reportService';
import {
  clampPastOrTodayISO,
  getCurrentMonthKey,
  getTodayISO,
  shiftDateISO,
  shiftMonthKey,
} from '../utils/dateRange';
import { createLatestRequestGuard } from '../utils/latestRequest';
import type { DailySummaryDTO, MonthlySummaryDTO, YearlySummaryDTO } from '../types/report';

export type ReportMode = 'daily' | 'monthly' | 'yearly';

export interface ReportsViewModel {
  mode: ReportMode;
  date: string;
  month: string;
  year: number;
  daily: DailySummaryDTO | null;
  monthly: MonthlySummaryDTO | null;
  yearly: YearlySummaryDTO | null;
  canNextPeriod: boolean;
  loading: boolean;
  error: string | null;
  setMode: (mode: ReportMode) => void;
  setDate: (next: string) => void;
  prevPeriod: () => void;
  nextPeriod: () => void;
  refresh: () => Promise<void>;
}

export function useReportsViewModel(
  enabled: boolean,
  firstDayOfMonth: number,
  accountId?: string | null,
  sourceApp?: string | null,
): ReportsViewModel {
  const [mode, setMode] = useState<ReportMode>('monthly');
  const [date, setDateState] = useState<string>(() => getTodayISO());
  const [month, setMonth] = useState<string>(() => getCurrentMonthKey());
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [daily, setDaily] = useState<DailySummaryDTO | null>(null);
  const [monthly, setMonthly] = useState<MonthlySummaryDTO | null>(null);
  const [yearly, setYearly] = useState<YearlySummaryDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestGuardRef = useRef(createLatestRequestGuard());

  const setDate = useCallback((next: string) => {
    setDateState((prev) => clampPastOrTodayISO(next, prev));
  }, []);

  const refresh = useCallback(async () => {
    const reqId = requestGuardRef.current.next();
    if (!enabled) {
      setDaily(null);
      setMonthly(null);
      setYearly(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (mode === 'daily') {
        const res = await reportService.daily(date, accountId, sourceApp);
        if (requestGuardRef.current.isLatest(reqId)) setDaily(res);
      } else if (mode === 'monthly') {
        const res = await reportService.monthly(month, firstDayOfMonth, accountId, sourceApp);
        if (requestGuardRef.current.isLatest(reqId)) setMonthly(res);
      } else {
        const res = await reportService.yearly(year, accountId, sourceApp);
        if (requestGuardRef.current.isLatest(reqId)) setYearly(res);
      }
    } catch (e) {
      if (requestGuardRef.current.isLatest(reqId)) {
        setError(e instanceof Error ? e.message : 'Failed to load report');
      }
    } finally {
      if (requestGuardRef.current.isLatest(reqId)) {
        setLoading(false);
      }
    }
  }, [enabled, mode, date, month, year, firstDayOfMonth, accountId, sourceApp]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const prevPeriod = useCallback(() => {
    if (mode === 'daily') setDateState((d) => shiftDateISO(d, -1));
    else if (mode === 'monthly') setMonth((m) => shiftMonthKey(m, -1));
    else setYear((y) => y - 1);
  }, [mode]);

  const nextPeriod = useCallback(() => {
    if (mode === 'daily') {
      setDateState((d) => clampPastOrTodayISO(shiftDateISO(d, 1), d));
    } else if (mode === 'monthly') {
      setMonth((m) => shiftMonthKey(m, 1));
    } else {
      setYear((y) => y + 1);
    }
  }, [mode]);

  const canNextPeriod = mode !== 'daily' || date < getTodayISO();

  return {
    mode,
    date,
    month,
    year,
    daily,
    monthly,
    yearly,
    canNextPeriod,
    loading,
    error,
    setMode,
    setDate,
    prevPeriod,
    nextPeriod,
    refresh,
  };
}
