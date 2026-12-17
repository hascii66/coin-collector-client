import { useEffect, useMemo, useState } from "react";
import type { AccountDTO } from "../types/account";
import type { CategoryDTO } from "../types/category";
import type { SlipTransactionDraft } from "../types/slip";
import type { TransactionDTO } from "../types/transaction";
import { isTempId } from "../utils/offlineQueueEngine";
import { matchCategorySuggestion } from "../utils/slipCategoryMatch";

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

export interface ResolvedSlipDraft {
  amount: string;
  currency: string;
  date: string;
  note: string;
  type: "income" | "expense";
  matchedCategory: CategoryDTO | null;
  unmatchedSuggestion: string;
}

export function resolveSlipDraft(
  slipDraft: SlipTransactionDraft | null | undefined,
  categories: CategoryDTO[],
): ResolvedSlipDraft | null {
  if (!slipDraft) return null;
  const matchedById = slipDraft.categoryId
    ? (categories.find((c) => c.id === slipDraft.categoryId) ?? null)
    : null;
  const matched =
    matchedById ??
    matchCategorySuggestion(
      slipDraft.categorySuggestion,
      categories,
      slipDraft.type,
    );
  return {
    amount:
      Number.isFinite(slipDraft.amount) && slipDraft.amount > 0
        ? String(slipDraft.amount)
        : "",
    currency: (slipDraft.currency || "THB").trim().toUpperCase(),
    date: slipDraft.date || "",
    note: slipDraft.merchantAsNote || "",
    type: slipDraft.type === "income" ? "income" : "expense",
    matchedCategory: matched,
    unmatchedSuggestion: matched
      ? ""
      : (slipDraft.categorySuggestion || "").trim(),
  };
}

export function useTransactionForm(
  accounts: AccountDTO[],
  defaultAccountId?: string | null,
  editing?: Pick<TransactionDTO, "id" | "account_id"> | null,
  baseCurrency?: string,
  slipDraft?: SlipTransactionDraft | null,
  categories: CategoryDTO[] = [],
) {
  const [accountId, setAccountId] = useState<string | null>(() =>
    resolveDefaultAccountId(accounts, defaultAccountId, editing),
  );

  useEffect(() => {
    setAccountId(resolveDefaultAccountId(accounts, defaultAccountId, editing));
  }, [accounts, defaultAccountId, editing]);

  const resolvedSlip = useMemo(
    () => resolveSlipDraft(slipDraft, categories),
    [slipDraft, categories],
  );

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const isAccountAllowed = (acc: AccountDTO) =>
    !hasSyncedAccountCurrencyMismatch(accounts, acc.id, editing, baseCurrency);

  return {
    accountId,
    setAccountId,
    activeAccounts,
    isSingleAccount: activeAccounts.length <= 1,
    isAccountAllowed,
    resolvedSlip,
    hasCurrencyMismatch: (targetId: string | null | undefined = accountId) =>
      hasSyncedAccountCurrencyMismatch(
        accounts,
        targetId,
        editing,
        baseCurrency,
      ),
  };
}
