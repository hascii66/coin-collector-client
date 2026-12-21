import { useCallback, useEffect, useRef, useState } from "react";
import { transactionService } from "../services/transactionService";
import { isValidISODate } from "../utils/dateRange";
import { createLatestRequestGuard } from "../utils/latestRequest";
import type { TransactionDTO, TransactionType } from "../types/transaction";

export type SearchTypeFilter = "" | TransactionType;

export interface SearchViewModel {
  query: string;
  from: string;
  to: string;
  type: SearchTypeFilter;
  categoryId: string;
  minAmount: string;
  maxAmount: string;
  items: TransactionDTO[];
  totalCount: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  setQuery: (v: string) => void;
  setFrom: (v: string) => void;
  setTo: (v: string) => void;
  setType: (v: SearchTypeFilter) => void;
  setCategoryId: (v: string) => void;
  setMinAmount: (v: string) => void;
  setMaxAmount: (v: string) => void;
  clearFilters: () => void;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
}

const PAGE_SIZE = 50;

export function useSearch(
  enabled: boolean,
  accountId?: string | null,
  sourceApp?: string | null,
): SearchViewModel {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [type, setType] = useState<SearchTypeFilter>("");
  const [categoryId, setCategoryId] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");

  const [items, setItems] = useState<TransactionDTO[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guardRef = useRef(createLatestRequestGuard());

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const buildParams = useCallback(
    (offset: number) => {
      const parsedMin = minAmount.trim() !== "" ? Number(minAmount) : undefined;
      const parsedMax = maxAmount.trim() !== "" ? Number(maxAmount) : undefined;
      return {
        account_id: accountId && accountId !== "all" ? accountId : undefined,
        source_app: sourceApp && sourceApp !== "all" ? sourceApp : undefined,
        q: debouncedQuery,
        from:
          from.trim() && isValidISODate(from.trim()) ? from.trim() : undefined,
        to: to.trim() && isValidISODate(to.trim()) ? to.trim() : undefined,
        type,
        category_id: categoryId || undefined,
        min_amount:
          parsedMin !== undefined && Number.isFinite(parsedMin)
            ? parsedMin
            : undefined,
        max_amount:
          parsedMax !== undefined && Number.isFinite(parsedMax)
            ? parsedMax
            : undefined,
        limit: PAGE_SIZE,
        offset,
      };
    },
    [
      accountId,
      sourceApp,
      debouncedQuery,
      from,
      to,
      type,
      categoryId,
      minAmount,
      maxAmount,
    ],
  );

  const refresh = useCallback(async () => {
    const reqId = guardRef.current.next();
    setLoadingMore(false);
    if (!enabled) {
      setItems([]);
      setTotalCount(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await transactionService.search(buildParams(0));
      if (guardRef.current.isLatest(reqId)) {
        setItems(res.items);
        setTotalCount(res.total_count);
      }
    } catch (e) {
      if (guardRef.current.isLatest(reqId)) {
        setError(e instanceof Error ? e.message : "Search failed");
      }
    } finally {
      if (guardRef.current.isLatest(reqId)) {
        setLoading(false);
      }
    }
  }, [enabled, buildParams]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const loadMore = useCallback(async () => {
    if (!enabled || loading || loadingMore || items.length >= totalCount)
      return;
    const reqId = guardRef.current.next();
    setLoadingMore(true);
    try {
      const res = await transactionService.search(buildParams(items.length));
      if (guardRef.current.isLatest(reqId)) {
        setItems((prev) => [...prev, ...res.items]);
        setTotalCount(res.total_count);
      }
    } catch (e) {
      if (guardRef.current.isLatest(reqId)) {
        setError(
          e instanceof Error ? e.message : "Failed to load more results",
        );
      }
    } finally {
      setLoadingMore(false);
    }
  }, [enabled, loading, loadingMore, items.length, totalCount, buildParams]);

  const clearFilters = useCallback(() => {
    setQuery("");
    setDebouncedQuery("");
    setFrom("");
    setTo("");
    setType("");
    setCategoryId("");
    setMinAmount("");
    setMaxAmount("");
  }, []);

  const deleteTransaction = useCallback(
    async (id: string) => {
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

  return {
    query,
    from,
    to,
    type,
    categoryId,
    minAmount,
    maxAmount,
    items,
    totalCount,
    hasMore: items.length < totalCount,
    loading,
    loadingMore,
    error,
    setQuery,
    setFrom,
    setTo,
    setType,
    setCategoryId,
    setMinAmount,
    setMaxAmount,
    clearFilters,
    loadMore,
    refresh,
    deleteTransaction,
  };
}
