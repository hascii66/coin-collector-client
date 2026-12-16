import { useCallback, useEffect, useState } from "react";
import { accountService } from "../services/accountService";
import type {
  AccountBalanceDTO,
  AccountDisplayMode,
  AccountDTO,
  AccountTransactionsSummaryDTO,
} from "../types/account";
import type { TransactionDTO } from "../types/transaction";

export interface AccountDetailViewModel {
  account: AccountDTO | null;
  balanceInfo: AccountBalanceDTO | null;
  transactions: TransactionDTO[];
  summary: AccountTransactionsSummaryDTO | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useAccountDetail(
  accountId: string | null,
  display: AccountDisplayMode,
): AccountDetailViewModel {
  const [account, setAccount] = useState<AccountDTO | null>(null);
  const [balanceInfo, setBalanceInfo] = useState<AccountBalanceDTO | null>(null);
  const [transactions, setTransactions] = useState<TransactionDTO[]>([]);
  const [summary, setSummary] =
    useState<AccountTransactionsSummaryDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!accountId) {
      setAccount(null);
      setBalanceInfo(null);
      setTransactions([]);
      setSummary(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [acc, bal, txRes] = await Promise.all([
        accountService.get(accountId),
        accountService.getBalance(accountId, display),
        accountService.listTransactions(accountId, { limit: 100, offset: 0 }),
      ]);
      setAccount(acc);
      setBalanceInfo(bal);
      setTransactions(Array.isArray(txRes?.items) ? txRes.items : []);
      setSummary(txRes?.summary ?? null);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to load account details",
      );
    } finally {
      setLoading(false);
    }
  }, [accountId, display]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    account,
    balanceInfo,
    transactions,
    summary,
    loading,
    error,
    refresh,
  };
}
