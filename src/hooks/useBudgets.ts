import { useCallback, useEffect, useState } from 'react';
import { budgetService } from '../services/budgetService';
import { getCurrentMonthKey, shiftMonthKey } from '../utils/dateRange';
import type { BudgetStatusDTO, UpsertBudgetRequestDTO } from '../types/budget';

export interface BudgetsViewModel {
  month: string;
  startDate: string;
  endDate: string;
  items: BudgetStatusDTO[];
  loading: boolean;
  error: string | null;
  prevMonth: () => void;
  nextMonth: () => void;
  refresh: () => Promise<void>;
  addBudget: (input: UpsertBudgetRequestDTO) => Promise<boolean>;
  editBudget: (id: string, input: UpsertBudgetRequestDTO) => Promise<boolean>;
  deleteBudget: (id: string) => Promise<void>;
}

export function useBudgets(
  enabled: boolean,
  firstDayOfMonth: number,
  accountId?: string | null,
): BudgetsViewModel {
  const [month, setMonth] = useState<string>(() => getCurrentMonthKey());
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [items, setItems] = useState<BudgetStatusDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await budgetService.list(month, firstDayOfMonth, accountId);
      setStartDate(res.start_date);
      setEndDate(res.end_date);
      setItems(res.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load budgets');
    } finally {
      setLoading(false);
    }
  }, [enabled, month, firstDayOfMonth, accountId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const prevMonth = useCallback(() => setMonth((m) => shiftMonthKey(m, -1)), []);
  const nextMonth = useCallback(() => setMonth((m) => shiftMonthKey(m, 1)), []);

  const addBudget = useCallback(
    async (input: UpsertBudgetRequestDTO): Promise<boolean> => {
      setError(null);
      try {
        await budgetService.create(input);
        await refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to create budget');
        return false;
      }
    },
    [refresh]
  );

  const editBudget = useCallback(
    async (id: string, input: UpsertBudgetRequestDTO): Promise<boolean> => {
      setError(null);
      try {
        await budgetService.update(id, input);
        await refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to update budget');
        return false;
      }
    },
    [refresh]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      setError(null);
      try {
        await budgetService.remove(id);
        await refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to delete budget');
      }
    },
    [refresh]
  );

  return {
    month,
    startDate,
    endDate,
    items,
    loading,
    error,
    prevMonth,
    nextMonth,
    refresh,
    addBudget,
    editBudget,
    deleteBudget,
  };
}
