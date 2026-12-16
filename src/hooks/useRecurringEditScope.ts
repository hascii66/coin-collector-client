import { useCallback, useMemo, useState } from "react";
import { invalidateOfflineCache } from "../services/apiClient";
import { recurringService } from "../services/recurringService";
import { clearRecurringPreviewCache } from "./useRecurringPreview";
import { getTodayISO, shiftDateISO } from "../utils/dateRange";
import type {
  EditRecurringScopeRequestDTO,
  EditRecurringScopeResponseDTO,
  RecurringFamilyOccurrenceDTO,
} from "../types/recurring";

export interface UseRecurringEditScopeOptions {
  fallbackDate?: string;
  onApplied?: (res: EditRecurringScopeResponseDTO) => Promise<void> | void;
}

export interface RecurringEditScopeViewModel {
  occurrences: RecurringFamilyOccurrenceDTO[];
  occurrencesLoading: boolean;
  applying: boolean;
  error: string | null;
  lastResult: EditRecurringScopeResponseDTO | null;
  defaultOccurrenceDate: string;
  hasProjectedOccurrences: boolean;
  clearError: () => void;
  previewScope: (
    from?: string,
    to?: string,
  ) => Promise<RecurringFamilyOccurrenceDTO[]>;
  applyEdit: (
    input: EditRecurringScopeRequestDTO,
  ) => Promise<EditRecurringScopeResponseDTO | null>;
}

export function pickDefaultOccurrenceDate(
  items: RecurringFamilyOccurrenceDTO[],
  fallback?: string,
): string {
  const today = getTodayISO();
  const nextProjected =
    items.find(
      (it) => it.status === "projected" && it.effective_date >= today,
    ) ?? items.find((it) => it.status === "projected");
  if (nextProjected) {
    return nextProjected.effective_date || nextProjected.occurrence_date;
  }
  return fallback || today;
}

export function useRecurringEditScope(
  ruleId: string | null,
  options?: UseRecurringEditScopeOptions,
): RecurringEditScopeViewModel {
  const [occurrences, setOccurrences] = useState<
    RecurringFamilyOccurrenceDTO[]
  >([]);
  const [occurrencesLoading, setOccurrencesLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResult, setLastResult] =
    useState<EditRecurringScopeResponseDTO | null>(null);

  const previewScope = useCallback(
    async (
      from = getTodayISO(),
      to = shiftDateISO(getTodayISO(), 90),
    ): Promise<RecurringFamilyOccurrenceDTO[]> => {
      if (!ruleId) {
        setOccurrences([]);
        return [];
      }
      setOccurrencesLoading(true);
      setError(null);
      try {
        const res = await recurringService.getOccurrences(ruleId, from, to);
        const list = Array.isArray(res?.items) ? res.items : [];
        setOccurrences(list);
        return list;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to load rule occurrences",
        );
        return [];
      } finally {
        setOccurrencesLoading(false);
      }
    },
    [ruleId],
  );

  const applyEdit = useCallback(
    async (
      input: EditRecurringScopeRequestDTO,
    ): Promise<EditRecurringScopeResponseDTO | null> => {
      if (!ruleId) return null;
      setApplying(true);
      setError(null);
      try {
        const res = await recurringService.editScope(ruleId, input);
        setLastResult(res);
        clearRecurringPreviewCache();
        await Promise.all([
          invalidateOfflineCache("/api/v1/recurring"),
          invalidateOfflineCache("/api/v1/transactions"),
        ]);
        await options?.onApplied?.(res);
        return res;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to apply scoped edit",
        );
        return null;
      } finally {
        setApplying(false);
      }
    },
    [options, ruleId],
  );

  const hasProjectedOccurrences = useMemo(
    () => occurrences.some((it) => it.status === "projected"),
    [occurrences],
  );

  const defaultOccurrenceDate = useMemo(
    () => pickDefaultOccurrenceDate(occurrences, options?.fallbackDate),
    [occurrences, options?.fallbackDate],
  );

  return {
    occurrences,
    occurrencesLoading,
    applying,
    error,
    lastResult,
    defaultOccurrenceDate,
    hasProjectedOccurrences,
    clearError: () => setError(null),
    previewScope,
    applyEdit,
  };
}
