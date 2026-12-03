import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { recurringService } from "../services/recurringService";
import { getLocalTzOffsetMinutes } from "../utils/dateRange";
import { createLatestRequestGuard } from "../utils/latestRequest";
import type { RecurringPreviewDTO } from "../types/recurring";

const previewCache = new Map<string, RecurringPreviewDTO[]>();

export function buildRecurringPreviewCacheKey(
  tzOffset: number,
  days: number,
): string {
  return `${tzOffset}:${days}`;
}

export function clearRecurringPreviewCache(): void {
  previewCache.clear();
}

export interface RecurringPreviewViewModel {
  items: RecurringPreviewDTO[];
  byRuleId: Map<string, RecurringPreviewDTO[]>;
  loading: boolean;
  error: string | null;
  refresh: (force?: boolean) => Promise<void>;
}

export function useRecurringPreview(
  enabled: boolean,
  days = 30,
  tzOffset = getLocalTzOffsetMinutes(),
): RecurringPreviewViewModel {
  const cacheKey = buildRecurringPreviewCacheKey(tzOffset, days);
  const [items, setItems] = useState<RecurringPreviewDTO[]>(
    () => previewCache.get(cacheKey) ?? [],
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guardRef = useRef(createLatestRequestGuard());

  const refresh = useCallback(
    async (force = false) => {
      if (!enabled) {
        setItems([]);
        setLoading(false);
        return;
      }
      if (!force && previewCache.has(cacheKey)) {
        setItems(previewCache.get(cacheKey)!);
        setLoading(false);
        setError(null);
        return;
      }
      const token = guardRef.current.next();
      setLoading(true);
      setError(null);
      try {
        const data = await recurringService.preview(days, tzOffset);
        if (!guardRef.current.isLatest(token)) return;
        const safe = Array.isArray(data) ? data : [];
        previewCache.set(cacheKey, safe);
        setItems(safe);
      } catch (e) {
        if (!guardRef.current.isLatest(token)) return;
        setError(
          e instanceof Error ? e.message : "Failed to load recurring preview",
        );
      } finally {
        if (guardRef.current.isLatest(token)) {
          setLoading(false);
        }
      }
    },
    [enabled, days, tzOffset, cacheKey],
  );

  useEffect(() => {
    void refresh(false);
  }, [refresh]);

  const byRuleId = useMemo(() => {
    const map = new Map<string, RecurringPreviewDTO[]>();
    for (const item of items) {
      const existing = map.get(item.rule_id);
      if (existing) existing.push(item);
      else map.set(item.rule_id, [item]);
    }
    return map;
  }, [items]);

  return { items, byRuleId, loading, error, refresh };
}
