import React, { act } from "react";
import { createRoot } from "react-dom/client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ACCOUNT_DISPLAY_STORAGE_KEY,
  useDisplayCurrencyForAccount,
} from "../useDisplayCurrencyForAccount";
import { useAccountDetail } from "../useAccountDetail";
import {
  SEEN_DEFAULT_ACCOUNT_KEY,
  useAccountBalance,
  useAccounts,
  type AccountsViewModel,
} from "../useAccounts";
import {
  ACCOUNT_FILTER_STORAGE_KEY,
  useAccountFilter,
  type AccountFilterViewModel,
} from "../useAccountFilter";
import { useBudgets } from "../useBudgets";
import { useReportsViewModel } from "../useReportsViewModel";
import { useSearch } from "../useSearch";
import { useTransactionsViewModel } from "../useTransactionsViewModel";
import { accountService } from "../../services/accountService";
import { budgetService } from "../../services/budgetService";
import { reportService } from "../../services/reportService";
import { transactionService } from "../../services/transactionService";
import type { AccountDTO } from "../../types/account";

const mockAccMain: AccountDTO = {
  id: "acc-1",
  user_id: "u1",
  name: "Main",
  kind: "cash",
  currency: "THB",
  opening_balance: 100,
  balance: 250,
  is_default: true,
  is_archived: false,
  color: "#1B7A82",
};

const mockAccBank: AccountDTO = {
  id: "acc-2",
  user_id: "u1",
  name: "KBank",
  kind: "bank",
  currency: "THB",
  opening_balance: 500,
  balance: 500,
  is_default: false,
  is_archived: false,
  color: "#157347",
};

describe("Phase 3b Accounts ViewModels", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("useAccounts handles CRUD, default swap, and archive guard", async () => {
    let listState = [mockAccMain];
    const listSpy = jest
      .spyOn(accountService, "list")
      .mockImplementation(async () => [...listState]);
    const createSpy = jest
      .spyOn(accountService, "create")
      .mockImplementation(async () => {
        listState = [mockAccMain, mockAccBank];
        return mockAccBank;
      });
    const setDefSpy = jest
      .spyOn(accountService, "setDefault")
      .mockImplementation(async () => {
        listState = [
          { ...mockAccMain, is_default: false },
          { ...mockAccBank, is_default: true },
        ];
        return { ...mockAccBank, is_default: true };
      });
    const archiveSpy = jest
      .spyOn(accountService, "archive")
      .mockImplementation(async (id) => {
        listState = listState.map((a) =>
          a.id === id ? { ...a, is_archived: true } : a,
        );
      });

    let latest!: AccountsViewModel;
    function Harness() {
      latest = useAccounts(true);
      return null;
    }

    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => {
      root.render(React.createElement(Harness));
      await Promise.resolve();
    });

    expect(listSpy).toHaveBeenCalledWith(true);
    expect(latest.accounts).toHaveLength(1);
    expect(latest.canArchive(mockAccMain)).toBe(false);

    // Guard blocks archiving sole/default account before calling API
    let ok = true;
    await act(async () => {
      ok = await latest.archiveAccount("acc-1");
    });
    expect(ok).toBe(false);
    expect(archiveSpy).not.toHaveBeenCalled();

    // Create second account
    await act(async () => {
      ok = await latest.addAccount({ name: "KBank", kind: "bank" });
      await Promise.resolve();
    });
    expect(ok).toBe(true);
    expect(createSpy).toHaveBeenCalled();
    expect(latest.accounts).toHaveLength(2);

    // Swap default to acc-2, then archiving acc-1 succeeds
    await act(async () => {
      ok = await latest.setDefaultAccount("acc-2");
      await Promise.resolve();
    });
    expect(ok).toBe(true);
    expect(setDefSpy).toHaveBeenCalledWith("acc-2");
    expect(latest.defaultAccount?.id).toBe("acc-2");

    await act(async () => {
      ok = await latest.archiveAccount("acc-1");
      await Promise.resolve();
    });
    expect(ok).toBe(true);
    expect(archiveSpy).toHaveBeenCalledWith("acc-1");
    expect(latest.archivedAccounts).toHaveLength(1);
    act(() => root.unmount());
  });

  it("useAccountBalance reads cached balance or fetches when absent", async () => {
    const getSpy = jest
      .spyOn(accountService, "get")
      .mockResolvedValue({ ...mockAccBank, balance: 888 });
    let balState!: ReturnType<typeof useAccountBalance>;

    function Harness({ id, list }: { id: string | null; list: AccountDTO[] }) {
      balState = useAccountBalance(id, list);
      return null;
    }

    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => {
      root.render(
        React.createElement(Harness, { id: "acc-1", list: [mockAccMain] }),
      );
      await Promise.resolve();
    });
    expect(balState.balance).toBe(250);
    expect(getSpy).not.toHaveBeenCalled();

    await act(async () => {
      root.render(
        React.createElement(Harness, { id: "acc-2", list: [mockAccMain] }),
      );
      await Promise.resolve();
    });
    expect(getSpy).toHaveBeenCalledWith("acc-2");
    expect(balState.balance).toBe(888);
    act(() => root.unmount());
  });

  it("useAccountFilter defaults to all and persists across reloads", async () => {
    await AsyncStorage.removeItem(ACCOUNT_FILTER_STORAGE_KEY);
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(ACCOUNT_FILTER_STORAGE_KEY);
    }

    let filterVm!: AccountFilterViewModel;
    function Harness() {
      filterVm = useAccountFilter();
      return null;
    }

    const container = document.createElement("div");
    const root1 = createRoot(container);
    await act(async () => {
      root1.render(React.createElement(Harness));
      await Promise.resolve();
    });
    expect(filterVm.selectedAccountId).toBe("all");
    expect(filterVm.activeAccountId).toBeUndefined();

    act(() => {
      filterVm.setSelectedAccountId("acc-2");
    });
    expect(filterVm.selectedAccountId).toBe("acc-2");
    expect(filterVm.activeAccountId).toBe("acc-2");
    act(() => root1.unmount());

    // Simulate reload
    const root2 = createRoot(container);
    await act(async () => {
      root2.render(React.createElement(Harness));
      await Promise.resolve();
    });
    expect(filterVm.selectedAccountId).toBe("acc-2");
    expect(filterVm.activeAccountId).toBe("acc-2");
    act(() => root2.unmount());
  });

  it("passes selected accountId filter to ledger, reports, budgets, and search services", async () => {
    const txListSpy = jest
      .spyOn(transactionService, "listByMonth")
      .mockResolvedValue({
        start_date: "2026-12-01",
        end_date: "2026-12-31",
        items: [],
        totals: { income: 0, expense: 0, balance: 0 },
      });
    const repSpy = jest.spyOn(reportService, "monthly").mockResolvedValue({
      month: "2026-12",
      start_date: "2026-12-01",
      end_date: "2026-12-31",
      income: 0,
      expense: 0,
      balance: 0,
      by_category: [],
    });
    const budSpy = jest.spyOn(budgetService, "list").mockResolvedValue({
      month: "2026-12",
      start_date: "2026-12-01",
      end_date: "2026-12-31",
      items: [],
    });
    const searchSpy = jest
      .spyOn(transactionService, "search")
      .mockResolvedValue({ items: [], total_count: 0, limit: 50, offset: 0 });

    function Harness() {
      useTransactionsViewModel(true, 1, "acc-2");
      useReportsViewModel(true, 1, "acc-2");
      useBudgets(true, 1, "acc-2");
      useSearch(true, "acc-2");
      return null;
    }

    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => {
      root.render(React.createElement(Harness));
      await Promise.resolve();
    });

    expect(txListSpy).toHaveBeenCalledWith(
      expect.any(String),
      1,
      "acc-2",
      undefined,
    );
    expect(repSpy).toHaveBeenCalledWith(
      expect.any(String),
      1,
      "acc-2",
      undefined,
    );
    expect(budSpy).toHaveBeenCalledWith(expect.any(String), 1, "acc-2");
    expect(searchSpy).toHaveBeenCalledWith(
      expect.objectContaining({ account_id: "acc-2" }),
    );
    act(() => root.unmount());
  });

  it("sorts default account first and shows one-time Main toast via cc_seen_default_account_v1", async () => {
    await AsyncStorage.removeItem(SEEN_DEFAULT_ACCOUNT_KEY);
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(SEEN_DEFAULT_ACCOUNT_KEY);
    }

    jest
      .spyOn(accountService, "list")
      .mockResolvedValue([mockAccBank, mockAccMain]);

    let vm1!: AccountsViewModel;
    function Harness() {
      vm1 = useAccounts(true);
      return null;
    }

    const container = document.createElement("div");
    const root1 = createRoot(container);
    await act(async () => {
      root1.render(React.createElement(Harness));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(vm1.accounts.map((a) => a.id)).toEqual(["acc-1", "acc-2"]);
    expect(vm1.showDefaultAccountToast).toBe(true);
    expect(await AsyncStorage.getItem(SEEN_DEFAULT_ACCOUNT_KEY)).toBe("1");

    act(() => vm1.dismissDefaultAccountToast());
    expect(vm1.showDefaultAccountToast).toBe(false);
    act(() => root1.unmount());

    // Subsequent mount should not show toast again
    let vm2!: AccountsViewModel;
    function Harness2() {
      vm2 = useAccounts(true);
      return null;
    }
    const root2 = createRoot(container);
    await act(async () => {
      root2.render(React.createElement(Harness2));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(vm2.showDefaultAccountToast).toBe(false);
    act(() => root2.unmount());
  });

  it("useAccountBalance exposes both native and base balances and useDisplayCurrencyForAccount persists cc_account_display_v1", async () => {
    const jpyAcc: AccountDTO = {
      ...mockAccBank,
      id: "acc-jpy",
      name: "JPY Wallet",
      currency: "JPY",
      balance: 120000,
      balance_native: 120000,
      balance_base: 28400,
    };

    let bal!: ReturnType<typeof useAccountBalance>;
    let dispSingle!: ReturnType<typeof useDisplayCurrencyForAccount>;
    let dispAll!: ReturnType<typeof useDisplayCurrencyForAccount>;

    function Harness() {
      bal = useAccountBalance("acc-jpy", [mockAccMain, jpyAcc]);
      dispSingle = useDisplayCurrencyForAccount("acc-jpy");
      dispAll = useDisplayCurrencyForAccount("all");
      return null;
    }

    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => {
      root.render(React.createElement(Harness));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(bal.balanceNative).toBe(120000);
    expect(bal.balanceBase).toBe(28400);
    expect(bal.currency).toBe("JPY");
    expect(dispSingle.displayMode).toBe("native");
    expect(dispAll.displayMode).toBe("base");

    await act(async () => {
      await dispSingle.toggleDisplayMode();
    });
    expect(dispSingle.displayMode).toBe("base");
    const stored = await AsyncStorage.getItem(ACCOUNT_DISPLAY_STORAGE_KEY);
    expect(stored).toContain('"acc-jpy":"base"');
    act(() => root.unmount());

    // Remount reads persisted mode
    let dispReloaded!: ReturnType<typeof useDisplayCurrencyForAccount>;
    function Harness2() {
      dispReloaded = useDisplayCurrencyForAccount("acc-jpy");
      return null;
    }
    const root2 = createRoot(container);
    await act(async () => {
      root2.render(React.createElement(Harness2));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(dispReloaded.displayMode).toBe("base");
    act(() => root2.unmount());
  });

  it("useAccountDetail loads dual balance and scoped transactions summary", async () => {
    jest.spyOn(accountService, "get").mockResolvedValue({
      ...mockAccBank,
      id: "acc-jpy",
      currency: "JPY",
      balance: 10000,
      balance_native: 10000,
      balance_base: 2400,
    });
    jest.spyOn(accountService, "getBalance").mockResolvedValue({
      account_id: "acc-jpy",
      currency: "JPY",
      base_currency: "THB",
      display: "native",
      amount: 10000,
      balance_native: 10000,
      balance_base: 2400,
    });
    jest.spyOn(accountService, "listTransactions").mockResolvedValue({
      items: [],
      summary: {
        native_total_income: 15000,
        native_total_expense: 5000,
        native_balance: 10000,
        base_total_income: 3600,
        base_total_expense: 1200,
        base_balance: 2400,
      },
    });

    let detail!: ReturnType<typeof useAccountDetail>;
    function Harness() {
      detail = useAccountDetail("acc-jpy", "native");
      return null;
    }
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => {
      root.render(React.createElement(Harness));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(detail.balanceInfo?.balance_native).toBe(10000);
    expect(detail.balanceInfo?.balance_base).toBe(2400);
    expect(detail.summary?.native_balance).toBe(10000);
    expect(detail.summary?.base_balance).toBe(2400);
    act(() => root.unmount());
  });
});
