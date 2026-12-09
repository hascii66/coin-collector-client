import { useCallback, useEffect, useState } from "react";
import { recurringService } from "../services/recurringService";
import { clearRecurringPreviewCache } from "./useRecurringPreview";
import type {
  RecurringRuleDTO,
  SalaryPresetRequestDTO,
  SalaryPresetResponseDTO,
  UpsertRecurringRequestDTO,
} from "../types/recurring";

export interface RecurringViewModel {
  rules: RecurringRuleDTO[];
  pendingRecurringCount: number;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addRule: (input: UpsertRecurringRequestDTO) => Promise<boolean>;
  editRule: (id: string, input: UpsertRecurringRequestDTO) => Promise<boolean>;
  deleteRule: (id: string) => Promise<void>;
  createSalaryPreset: (
    input: SalaryPresetRequestDTO,
  ) => Promise<SalaryPresetResponseDTO | null>;
}

export function useRecurring(
  enabled: boolean,
  accountId?: string | null,
): RecurringViewModel {
  const [rules, setRules] = useState<RecurringRuleDTO[]>([]);
  const [pendingRecurringCount, setPendingRecurringCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setRules([]);
      setPendingRecurringCount(0);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await recurringService.list(undefined, accountId);
      setRules(res.items);
      setPendingRecurringCount(res.pending_recurring_count);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to load recurring rules",
      );
    } finally {
      setLoading(false);
    }
  }, [enabled, accountId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addRule = useCallback(
    async (input: UpsertRecurringRequestDTO): Promise<boolean> => {
      setError(null);
      try {
        await recurringService.create(input);
        clearRecurringPreviewCache();
        await refresh();
        return true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to create recurring rule",
        );
        return false;
      }
    },
    [refresh],
  );

  const editRule = useCallback(
    async (id: string, input: UpsertRecurringRequestDTO): Promise<boolean> => {
      setError(null);
      try {
        await recurringService.update(id, input);
        clearRecurringPreviewCache();
        await refresh();
        return true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to update recurring rule",
        );
        return false;
      }
    },
    [refresh],
  );

  const deleteRule = useCallback(
    async (id: string) => {
      setError(null);
      try {
        await recurringService.remove(id);
        clearRecurringPreviewCache();
        await refresh();
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to delete recurring rule",
        );
      }
    },
    [refresh],
  );

  const createSalaryPreset = useCallback(
    async (
      input: SalaryPresetRequestDTO,
    ): Promise<SalaryPresetResponseDTO | null> => {
      setError(null);
      try {
        const res = await recurringService.createSalaryPreset(input);
        clearRecurringPreviewCache();
        await refresh();
        return res;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to create salary preset",
        );
        return null;
      }
    },
    [refresh],
  );

  return {
    rules,
    pendingRecurringCount,
    loading,
    error,
    refresh,
    addRule,
    editRule,
    deleteRule,
    createSalaryPreset,
  };
}
