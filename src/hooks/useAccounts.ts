import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import { accountService } from "../services/accountService";
import { subscribeAccountCacheInvalidated } from "../services/apiClient";
import type { AccountDTO, UpsertAccountRequestDTO } from "../types/account";

export const SEEN_DEFAULT_ACCOUNT_KEY = "cc_seen_default_account_v1";

async function readSeenDefaultFlag(): Promise<boolean> {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      if (window.localStorage.getItem(SEEN_DEFAULT_ACCOUNT_KEY) === "1") {
        return true;
      }
    } catch {
      // Fallback to AsyncStorage
    }
  }
  try {
    return (await AsyncStorage.getItem(SEEN_DEFAULT_ACCOUNT_KEY)) === "1";
  } catch {
    return false;
  }
}

async function markSeenDefaultFlag(): Promise<void> {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      window.localStorage.setItem(SEEN_DEFAULT_ACCOUNT_KEY, "1");
    } catch {
      // Ignore storage quota errors
    }
  }
  try {
    await AsyncStorage.setItem(SEEN_DEFAULT_ACCOUNT_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

export function sortAccountsDefaultFirst(list: AccountDTO[]): AccountDTO[] {
  return [...list].sort((a, b) => {
    const defDiff = Number(Boolean(b.is_default)) - Number(Boolean(a.is_default));
    if (defDiff !== 0) return defDiff;
    return a.name.localeCompare(b.name);
  });
}

export interface AccountsViewModel {
  accounts: AccountDTO[];
  archivedAccounts: AccountDTO[];
  allAccounts: AccountDTO[];
  defaultAccount: AccountDTO | null;
  loading: boolean;
  error: string | null;
  showDefaultAccountToast: boolean;
  dismissDefaultAccountToast: () => void;
  clearError: () => void;
  refresh: () => Promise<void>;
  addAccount: (input: UpsertAccountRequestDTO) => Promise<boolean>;
  editAccount: (id: string, input: UpsertAccountRequestDTO) => Promise<boolean>;
  archiveAccount: (id: string) => Promise<boolean>;
  setDefaultAccount: (id: string) => Promise<boolean>;
  canArchive: (account: AccountDTO) => boolean;
}

export function useAccounts(enabled: boolean): AccountsViewModel {
  const [allAccounts, setAllAccounts] = useState<AccountDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDefaultAccountToast, setShowDefaultAccountToast] = useState(false);
  const checkedDefaultRef = useRef(false);

  const clearError = useCallback(() => setError(null), []);
  const dismissDefaultAccountToast = useCallback(
    () => setShowDefaultAccountToast(false),
    [],
  );

  const refresh = useCallback(async () => {
    if (!enabled) {
      setAllAccounts([]);
      checkedDefaultRef.current = false;
      setShowDefaultAccountToast(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await accountService.list(true);
      setAllAccounts(list);
      if (
        !checkedDefaultRef.current &&
        list.some((a) => !a.is_archived && a.is_default && a.name === "Main")
      ) {
        checkedDefaultRef.current = true;
        const alreadySeen = await readSeenDefaultFlag();
        if (!alreadySeen) {
          await markSeenDefaultFlag();
          setShowDefaultAccountToast(true);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load accounts");
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!enabled) return;
    return subscribeAccountCacheInvalidated(() => {
      void refresh();
    });
  }, [enabled, refresh]);

  const accounts = useMemo(
    () => sortAccountsDefaultFirst(allAccounts.filter((a) => !a.is_archived)),
    [allAccounts],
  );
  const archivedAccounts = useMemo(
    () => sortAccountsDefaultFirst(allAccounts.filter((a) => a.is_archived)),
    [allAccounts],
  );
  const defaultAccount = useMemo(
    () => accounts.find((a) => a.is_default) ?? accounts[0] ?? null,
    [accounts],
  );

  const canArchive = useCallback(
    (account: AccountDTO) =>
      !account.is_archived && !account.is_default && accounts.length > 1,
    [accounts.length],
  );

  const addAccount = useCallback(
    async (input: UpsertAccountRequestDTO): Promise<boolean> => {
      setError(null);
      try {
        await accountService.create(input);
        await refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to create account");
        return false;
      }
    },
    [refresh],
  );

  const editAccount = useCallback(
    async (id: string, input: UpsertAccountRequestDTO): Promise<boolean> => {
      setError(null);
      try {
        await accountService.update(id, input);
        await refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to update account");
        return false;
      }
    },
    [refresh],
  );

  const archiveAccount = useCallback(
    async (id: string): Promise<boolean> => {
      const target = accounts.find((a) => a.id === id);
      if (target && !canArchive(target)) {
        setError("Requires another default account");
        return false;
      }
      setError(null);
      try {
        await accountService.archive(id);
        await refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to archive account");
        return false;
      }
    },
    [accounts, canArchive, refresh],
  );

  const setDefaultAccount = useCallback(
    async (id: string): Promise<boolean> => {
      setError(null);
      try {
        await accountService.setDefault(id);
        await refresh();
        return true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to set default account",
        );
        return false;
      }
    },
    [refresh],
  );

  return {
    accounts,
    archivedAccounts,
    allAccounts,
    defaultAccount,
    loading,
    error,
    showDefaultAccountToast,
    dismissDefaultAccountToast,
    clearError,
    refresh,
    addAccount,
    editAccount,
    archiveAccount,
    setDefaultAccount,
    canArchive,
  };
}

export interface AccountBalanceState {
  account: AccountDTO | null;
  balance: number;
  balanceNative: number;
  balanceBase: number;
  currency: string;
  loading: boolean;
  error: string | null;
}

export function useAccountBalance(
  accountId: string | null,
  accounts: AccountDTO[] = [],
): AccountBalanceState {
  const cached = useMemo(
    () =>
      accountId ? (accounts.find((a) => a.id === accountId) ?? null) : null,
    [accountId, accounts],
  );
  const [fetched, setFetched] = useState<AccountDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalidationTick, setInvalidationTick] = useState(0);

  useEffect(() => {
    return subscribeAccountCacheInvalidated(() => {
      setFetched(null);
      setInvalidationTick((v) => v + 1);
    });
  }, []);

  useEffect(() => {
    if (!accountId || cached) {
      setFetched(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    accountService
      .get(accountId)
      .then((acc) => {
        if (!cancelled) setFetched(acc);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load balance");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [accountId, cached, invalidationTick]);

  const account = cached ?? fetched;
  const baseVal = account?.balance_base ?? account?.balance ?? 0;
  const nativeVal = account?.balance_native ?? account?.balance ?? 0;
  return {
    account,
    balance: baseVal,
    balanceNative: nativeVal,
    balanceBase: baseVal,
    currency: account?.currency ?? "THB",
    loading,
    error,
  };
}
