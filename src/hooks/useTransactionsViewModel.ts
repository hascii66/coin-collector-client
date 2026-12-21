import { useCallback, useEffect, useMemo, useState } from "react";
import { transactionService } from "../services/transactionService";
import { settingsService } from "../services/settingsService";
import { getCurrentMonthKey, shiftMonthKey } from "../utils/dateRange";
import {
  resolveExportMimeType,
  transactionsToCSV,
  transactionsToJSON,
} from "../utils/exportData";
import type {
  TransactionDTO,
  TransactionTotalsDTO,
  TransactionType,
  UpsertTransactionRequestDTO,
} from "../types/transaction";

export type TransactionFilterType = "all" | TransactionType;

export interface TransactionsViewModel {
  month: string;
  startDate: string;
  endDate: string;
  items: TransactionDTO[];
  filteredItems: TransactionDTO[];
  incomeCount: number;
  expenseCount: number;
  totals: TransactionTotalsDTO;
  pendingRecurringCount: number;
  typeFilter: TransactionFilterType;
  searchQuery: string;
  loading: boolean;
  error: string | null;
  setTypeFilter: (f: TransactionFilterType) => void;
  setSearchQuery: (q: string) => void;
  clearFilters: () => void;
  clearError: () => void;
  prevMonth: () => void;
  nextMonth: () => void;
  refresh: () => Promise<void>;
  addTransaction: (input: UpsertTransactionRequestDTO) => Promise<boolean>;
  editTransaction: (
    id: string,
    input: UpsertTransactionRequestDTO,
  ) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<void>;
  exportCSV: () => Promise<void>;
  exportJSON: () => Promise<void>;
}

const EMPTY_TOTALS: TransactionTotalsDTO = {
  income: 0,
  expense: 0,
  balance: 0,
};

export function useTransactionsViewModel(
  enabled: boolean,
  firstDayOfMonth: number,
  accountId?: string | null,
  sourceApp?: string | null,
): TransactionsViewModel {
  const [month, setMonth] = useState<string>(() => getCurrentMonthKey());
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [items, setItems] = useState<TransactionDTO[]>([]);
  const [totals, setTotals] = useState<TransactionTotalsDTO>(EMPTY_TOTALS);
  const [pendingRecurringCount, setPendingRecurringCount] = useState(0);
  const [typeFilter, setTypeFilter] = useState<TransactionFilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setItems([]);
      setTotals(EMPTY_TOTALS);
      setPendingRecurringCount(0);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await transactionService.listByMonth(
        month,
        firstDayOfMonth,
        accountId,
        sourceApp,
      );
      setStartDate(res.start_date);
      setEndDate(res.end_date);
      setItems(res.items);
      setTotals(res.totals);
      setPendingRecurringCount(Number(res.pending_recurring_count ?? 0));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }, [enabled, month, firstDayOfMonth, accountId, sourceApp]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const { filteredItems, incomeCount, expenseCount } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    const q = searchQuery.trim().toLowerCase();
    const filtered: TransactionDTO[] = [];
    for (const tx of items) {
      if (tx.type === "income") inc++;
      else exp++;
      if (typeFilter !== "all" && tx.type !== typeFilter) continue;
      if (
        q &&
        !tx.category.toLowerCase().includes(q) &&
        !tx.note.toLowerCase().includes(q)
      ) {
        continue;
      }
      filtered.push(tx);
    }
    return { filteredItems: filtered, incomeCount: inc, expenseCount: exp };
  }, [items, typeFilter, searchQuery]);

  const prevMonth = useCallback(
    () => setMonth((m) => shiftMonthKey(m, -1)),
    [],
  );
  const nextMonth = useCallback(() => setMonth((m) => shiftMonthKey(m, 1)), []);
  const clearFilters = useCallback(() => {
    setTypeFilter("all");
    setSearchQuery("");
  }, []);
  const clearError = useCallback(() => setError(null), []);

  const addTransaction = useCallback(
    async (input: UpsertTransactionRequestDTO): Promise<boolean> => {
      setError(null);
      try {
        await transactionService.create(input);
        await refresh();
        return true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to create transaction",
        );
        return false;
      }
    },
    [refresh],
  );

  const editTransaction = useCallback(
    async (
      id: string,
      input: UpsertTransactionRequestDTO,
    ): Promise<boolean> => {
      setError(null);
      try {
        await transactionService.update(id, input);
        await refresh();
        return true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to update transaction",
        );
        return false;
      }
    },
    [refresh],
  );

  const deleteTransaction = useCallback(
    async (id: string): Promise<void> => {
      setError(null);
      try {
        await transactionService.remove(id);
        await refresh();
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to delete transaction",
        );
      }
    },
    [refresh],
  );

  const exportCSV = useCallback(async () => {
    try {
      const csv = transactionsToCSV(filteredItems);
      await settingsService.exportTextFile(
        `coin-collector-${month}.csv`,
        resolveExportMimeType("csv"),
        csv,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    }
  }, [filteredItems, month]);

  const exportJSON = useCallback(async () => {
    try {
      const json = transactionsToJSON(filteredItems);
      await settingsService.exportTextFile(
        `coin-collector-${month}.json`,
        resolveExportMimeType("json"),
        json,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    }
  }, [filteredItems, month]);

  return {
    month,
    startDate,
    endDate,
    items,
    filteredItems,
    incomeCount,
    expenseCount,
    totals,
    pendingRecurringCount,
    typeFilter,
    searchQuery,
    loading,
    error,
    setTypeFilter,
    setSearchQuery,
    clearFilters,
    clearError,
    prevMonth,
    nextMonth,
    refresh,
    addTransaction,
    editTransaction,
    deleteTransaction,
    exportCSV,
    exportJSON,
  };
}
