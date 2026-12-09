import { useCallback, useEffect, useState } from "react";
import { subscribeTransactionDetailInvalidated } from "../services/apiClient";
import { transactionService } from "../services/transactionService";
import type { TransactionDTO } from "../types/transaction";

const transactionDetailCache = new Map<string, TransactionDTO>();

export function getCachedTransactionDetail(id: string): TransactionDTO | null {
  return transactionDetailCache.get(id) ?? null;
}

export function setCachedTransactionDetail(tx: TransactionDTO): void {
  transactionDetailCache.set(tx.id, tx);
}

export function invalidateTransactionDetailCache(txIds?: string[]): void {
  if (!txIds || txIds.length === 0) {
    transactionDetailCache.clear();
    return;
  }
  for (const id of txIds) {
    transactionDetailCache.delete(id);
  }
}

export interface TransactionDetailState {
  transaction: TransactionDTO | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/** Provides single-transaction detail state and invalidates on account_id reconciliation. */
export function useTransactionDetail(
  txId: string | null,
  initialTx?: TransactionDTO | null,
): TransactionDetailState {
  const [transaction, setTransaction] = useState<TransactionDTO | null>(() => {
    if (!txId) return null;
    return transactionDetailCache.get(txId) ?? initialTx ?? null;
  });
  const [dirtyVersion, setDirtyVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return subscribeTransactionDetailInvalidated((invalidatedIds) => {
      invalidateTransactionDetailCache(invalidatedIds);
      if (txId && invalidatedIds.includes(txId)) {
        setDirtyVersion((v) => v + 1);
      }
    });
  }, [txId]);

  const fetchDetail = useCallback(
    async (force = false) => {
      if (!txId) {
        setTransaction(null);
        return;
      }
      if (!force) {
        const cached = transactionDetailCache.get(txId);
        if (cached) {
          setTransaction(cached);
          return;
        }
        if (initialTx && initialTx.id === txId) {
          transactionDetailCache.set(txId, initialTx);
          setTransaction(initialTx);
          return;
        }
      }
      setLoading(true);
      setError(null);
      try {
        const fresh = await transactionService.getById(txId);
        transactionDetailCache.set(txId, fresh);
        setTransaction(fresh);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load transaction");
      } finally {
        setLoading(false);
      }
    },
    [txId, initialTx],
  );

  useEffect(() => {
    void fetchDetail(dirtyVersion > 0);
  }, [fetchDetail, dirtyVersion]);

  const refresh = useCallback(() => fetchDetail(true), [fetchDetail]);

  return { transaction, loading, error, refresh };
}
