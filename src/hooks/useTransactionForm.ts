import { useEffect, useState } from "react";
import type { AccountDTO } from "../types/account";
import type { TransactionDTO } from "../types/transaction";
import { isTempId } from "../utils/offlineQueueEngine";

export function resolveDefaultAccountId(
  accounts: AccountDTO[],
  explicitDefaultId?: string | null,
  editing?: Pick<TransactionDTO, "account_id"> | null,
): string | null {
  if (editing?.account_id) {
    return editing.account_id;
  }
  if (explicitDefaultId) {
    return explicitDefaultId;
  }
  const active = accounts.filter((a) => !a.is_archived);
  return (active.find((a) => a.is_default) ?? active[0])?.id ?? null;
}

/** Check whether moving an already-synced transaction to targetAccountId violates v1 currency parity. */
export function hasSyncedAccountCurrencyMismatch(
  accounts: AccountDTO[],
  targetAccountId: string | null | undefined,
  editing?: Pick<TransactionDTO, "id" | "account_id"> | null,
  baseCurrency?: string,
): boolean {
  if (!editing?.id || isTempId(editing.id) || !targetAccountId) {
    return false;
  }
  if (editing.account_id && targetAccountId === editing.account_id) {
    return false;
  }
  const target = accounts.find((a) => a.id === targetAccountId);
  if (!target?.currency) return false;
  const origAcc = editing.account_id
    ? accounts.find((a) => a.id === editing.account_id)
    : undefined;
  const expectedCurrency = (
    origAcc?.currency ||
    baseCurrency ||
    accounts.find((a) => a.is_default)?.currency ||
    ""
  ).toUpperCase();
  if (!expectedCurrency) return false;
  return target.currency.toUpperCase() !== expectedCurrency;
}

export function useTransactionForm(
  accounts: AccountDTO[],
  defaultAccountId?: string | null,
  editing?: Pick<TransactionDTO, "id" | "account_id"> | null,
  baseCurrency?: string,
) {
  const [accountId, setAccountId] = useState<string | null>(() =>
    resolveDefaultAccountId(accounts, defaultAccountId, editing),
  );

  useEffect(() => {
    setAccountId(resolveDefaultAccountId(accounts, defaultAccountId, editing));
  }, [accounts, defaultAccountId, editing]);

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const isAccountAllowed = (acc: AccountDTO) =>
    !hasSyncedAccountCurrencyMismatch(accounts, acc.id, editing, baseCurrency);

  return {
    accountId,
    setAccountId,
    activeAccounts,
    isSingleAccount: activeAccounts.length <= 1,
    isAccountAllowed,
    hasCurrencyMismatch: (targetId: string | null | undefined = accountId) =>
      hasSyncedAccountCurrencyMismatch(
        accounts,
        targetId,
        editing,
        baseCurrency,
      ),
  };
}
