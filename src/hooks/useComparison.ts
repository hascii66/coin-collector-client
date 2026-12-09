import { useCallback, useEffect, useRef, useState } from "react";
import { reportService } from "../services/reportService";
import { createLatestRequestGuard } from "../utils/latestRequest";
import type {
  ComparisonKind,
  ComparisonMode,
  ComparisonReportDTO,
} from "../types/report";

const comparisonCache = new Map<string, ComparisonReportDTO>();

export function buildComparisonCacheKey(
  mode: ComparisonMode,
  period: string,
  firstDay: number,
  compare: ComparisonKind,
  accountId?: string | null,
): string {
  const base = `${mode}:${period}:${firstDay}:${compare}`;
  return accountId && accountId !== "all" ? `${base}:${accountId}` : base;
}

export function clearComparisonCache(): void {
  comparisonCache.clear();
}

export interface ComparisonViewModel {
  data: ComparisonReportDTO | null;
  compare: ComparisonKind;
  setCompare: (kind: ComparisonKind) => void;
  loading: boolean;
  error: string | null;
  refresh: (force?: boolean) => Promise<void>;
}

export function useComparison(
  enabled: boolean,
  mode: ComparisonMode,
  period: string,
  firstDay: number,
  initialCompare: ComparisonKind = "prev",
  accountId?: string | null,
): ComparisonViewModel {
  const [compare, setCompare] = useState<ComparisonKind>(initialCompare);
  const effectiveCompare: ComparisonKind = mode === "year" ? "yoy" : compare;
  const cacheKey = buildComparisonCacheKey(
    mode,
    period,
    firstDay,
    effectiveCompare,
    accountId,
  );

  const [data, setData] = useState<ComparisonReportDTO | null>(
    () => comparisonCache.get(cacheKey) ?? null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guardRef = useRef(createLatestRequestGuard());

  const refresh = useCallback(
    async (force = false) => {
      if (!enabled || !period) {
        setLoading(false);
        return;
      }
      if (!force && comparisonCache.has(cacheKey)) {
        setData(comparisonCache.get(cacheKey)!);
        setLoading(false);
        setError(null);
        return;
      }
      const token = guardRef.current.next();
      setLoading(true);
      setError(null);
      try {
        const res =
          accountId && accountId !== "all"
            ? await reportService.comparison(
                mode,
                period,
                firstDay,
                effectiveCompare,
                accountId,
              )
            : await reportService.comparison(
                mode,
                period,
                firstDay,
                effectiveCompare,
              );
        if (!guardRef.current.isLatest(token)) return;
        comparisonCache.set(cacheKey, res);
        setData(res);
      } catch (e) {
        if (!guardRef.current.isLatest(token)) return;
        setError(
          e instanceof Error ? e.message : "Failed to load period comparison",
        );
      } finally {
        if (guardRef.current.isLatest(token)) {
          setLoading(false);
        }
      }
    },
    [enabled, mode, period, firstDay, effectiveCompare, cacheKey, accountId],
  );

  useEffect(() => {
    void refresh(false);
  }, [refresh]);

  return {
    data,
    compare: effectiveCompare,
    setCompare,
    loading,
    error,
    refresh,
  };
}
