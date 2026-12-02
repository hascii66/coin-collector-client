import { useCallback, useEffect, useState } from 'react';
import { recurringService } from '../services/recurringService';
import type { RecurringRuleDTO, UpsertRecurringRequestDTO } from '../types/recurring';

export interface RecurringViewModel {
  rules: RecurringRuleDTO[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addRule: (input: UpsertRecurringRequestDTO) => Promise<boolean>;
  editRule: (id: string, input: UpsertRecurringRequestDTO) => Promise<boolean>;
  deleteRule: (id: string) => Promise<void>;
}

export function useRecurring(enabled: boolean): RecurringViewModel {
  const [rules, setRules] = useState<RecurringRuleDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setRules([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await recurringService.list();
      setRules(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load recurring rules');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addRule = useCallback(
    async (input: UpsertRecurringRequestDTO): Promise<boolean> => {
      setError(null);
      try {
        await recurringService.create(input);
        await refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to create recurring rule');
        return false;
      }
    },
    [refresh]
  );

  const editRule = useCallback(
    async (id: string, input: UpsertRecurringRequestDTO): Promise<boolean> => {
      setError(null);
      try {
        await recurringService.update(id, input);
        await refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to update recurring rule');
        return false;
      }
    },
    [refresh]
  );

  const deleteRule = useCallback(
    async (id: string) => {
      setError(null);
      try {
        await recurringService.remove(id);
        await refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to delete recurring rule');
      }
    },
    [refresh]
  );

  return { rules, loading, error, refresh, addRule, editRule, deleteRule };
}
