import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { AccountFilterChips } from "../AccountFilterChips";
import { AccountFormSheet } from "../AccountFormSheet";
import { TransactionFormModal } from "../TransactionFormModal";
import { AccountsView } from "../../views/AccountsView";
import { BudgetsView } from "../../views/BudgetsView";
import { accountService } from "../../services/accountService";
import * as fxService from "../../services/fxService";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";
import type { AccountDTO } from "../../types/account";
import type { AccountsViewModel } from "../../hooks/useAccounts";

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

jest.mock("../BottomSheet", () => ({
  BottomSheet: ({ visible, title, children, footer }: any) =>
    visible
      ? require("react").createElement("div", null, title, children, footer)
      : null,
}));

jest.mock("../DatePickerField", () => ({
  DatePickerField: ({ label, picker }: any) =>
    require("react").createElement("div", null, `${label}:${picker.value}`),
}));

jest.mock("../CategoryIcon", () => ({ CategoryIcon: () => null }));
jest.mock("../SkeletonRows", () => ({
  SkeletonRows: () => null,
  BudgetsSkeleton: () => null,
}));

const accMain: AccountDTO = {
  id: "acc-1",
  user_id: "u1",
  name: "Main",
  kind: "cash",
  currency: "THB",
  opening_balance: 100,
  balance: 350,
  is_default: true,
  is_archived: false,
  color: "#1B7A82",
};

const accBank: AccountDTO = {
  id: "acc-2",
  user_id: "u1",
  name: "KBank",
  kind: "bank",
  currency: "THB",
  opening_balance: 500,
  balance: 1200,
  is_default: false,
  is_archived: false,
  color: "#157347",
};

describe("Phase 3b Accounts UI", () => {
  const t = getTranslations("en");

  it("AccountFilterChips renders All accounts + account chips and triggers selection", () => {
    const onSelect = jest.fn();
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(AccountFilterChips, {
          accounts: [accMain, accBank],
          selectedId: "all",
          onSelect,
          theme: LIGHT_THEME,
          t,
        }),
      );
    });

    expect(container.textContent).toContain(t.allAccounts);
    expect(container.textContent).toContain("Main");
    expect(container.textContent).toContain("KBank");

    const buttons = Array.from(container.querySelectorAll("button"));
    const kbankBtn = buttons.find((b) => b.textContent === "KBank");
    act(() => kbankBtn?.click());
    expect(onSelect).toHaveBeenCalledWith("acc-2");
    act(() => root.unmount());
  });

  it("TransactionFormModal defaults account_id and disables chip on single account", () => {
    const onSubmit = jest.fn(async () => true);
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TransactionFormModal, {
          visible: true,
          editing: null,
          categories: [
            {
              id: "c1",
              user_id: "u1",
              name: "Food",
              type: "expense",
              icon: "",
            },
          ],
          accounts: [accMain],
          defaultAccountId: "acc-1",
          baseCurrency: "THB",
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
          onSubmit,
        }),
      );
    });

    const buttons = Array.from(container.querySelectorAll("button"));
    const mainChip = buttons.find((b) => b.textContent?.includes("Main")) as
      | HTMLButtonElement
      | undefined;
    expect(mainChip).toBeDefined();
    expect(mainChip?.disabled).toBe(true);
    act(() => root.unmount());
  });

  it("BudgetsView renders filter chips and nullable account picker in sheet", () => {
    const onSelectAccount = jest.fn();
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(BudgetsView, {
          vm: {
            month: "2026-12",
            startDate: "2026-12-01",
            endDate: "2026-12-31",
            items: [],
            loading: false,
            error: null,
            prevMonth: jest.fn(),
            nextMonth: jest.fn(),
            refresh: jest.fn(async () => {}),
            addBudget: jest.fn(async () => true),
            editBudget: jest.fn(async () => true),
            deleteBudget: jest.fn(async () => {}),
          },
          categories: [],
          accounts: [accMain, accBank],
          selectedAccountId: "acc-1",
          onSelectAccount,
          currency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
        }),
      );
    });

    expect(container.textContent).toContain(t.allAccounts);
    expect(container.textContent).toContain("Main");
    expect(container.textContent).toContain("KBank");
    act(() => root.unmount());
  });

  it("AccountsView sorts default first, collapses Archived section, renders Main toast, and checks i18n completeness", () => {
    const th = getTranslations("th");
    expect(Object.keys(th).sort()).toEqual(Object.keys(t).sort());

    const accArchived: AccountDTO = {
      ...accBank,
      id: "acc-arch",
      name: "Old Wallet",
      is_archived: true,
    };
    const dismissDefaultAccountToast = jest.fn();
    const vm: AccountsViewModel = {
      accounts: [accBank, accMain],
      archivedAccounts: [accArchived],
      allAccounts: [accBank, accMain, accArchived],
      defaultAccount: accMain,
      loading: false,
      error: null,
      showDefaultAccountToast: true,
      dismissDefaultAccountToast,
      clearError: jest.fn(),
      refresh: jest.fn(async () => {}),
      addAccount: jest.fn(async () => true),
      editAccount: jest.fn(async () => true),
      archiveAccount: jest.fn(async () => false),
      setDefaultAccount: jest.fn(async () => true),
      canArchive: (a) => !a.is_default && !a.is_archived,
    };

    const container = document.createElement("div");
    const root = createRoot(container);
    act(() => {
      root.render(
        React.createElement(AccountsView, {
          vm,
          currency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
        }),
      );
    });

    // One-time Main backfill toast visible
    expect(container.textContent).toContain(t.backfilledDefaultAccountToast);
    // Default account sorted before secondary active account
    const text = container.textContent ?? "";
    expect(text.indexOf("Main")).toBeLessThan(text.indexOf("KBank"));
    // Archived section collapsed initially
    expect(text).toContain(`${t.archivedSection} (1)`);
    expect(text).not.toContain("Old Wallet");

    const archiveToggle = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.archivedSection),
    );
    act(() => archiveToggle?.click());
    expect(container.textContent).toContain("Old Wallet");

    expect(container.textContent).toContain(t.accounts);
    expect(container.textContent).toContain(t.defaultBadge);
    expect(container.textContent).toContain(t.requiresAnotherDefaultAccount);
    act(() => root.unmount());
  });

  it("AccountFormSheet allows foreign currency selection and submits chosen currency", async () => {
    const onSubmit = jest.fn(async () => true);
    const onClose = jest.fn();
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(AccountFormSheet, {
          visible: true,
          editing: null,
          baseCurrency: "THB",
          theme: LIGHT_THEME,
          t,
          onClose,
          onSubmit,
        }),
      );
    });

    const jpyChip = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === "JPY",
    );
    expect(jpyChip).toBeDefined();
    act(() => jpyChip?.click());

    expect(container.textContent).toContain(
      t.accountCurrencyNoticeTemplate
        .replace("{currency}", "JPY")
        .replace("{base}", "THB"),
    );
    expect(container.textContent).toContain(`${t.openingBalance} (JPY)`);

    const nameInput = container.querySelector(
      `input[placeholder="${t.accountName}"]`,
    ) as HTMLInputElement;
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      setter?.call(nameInput, "Tokyo Cash");
      nameInput.dispatchEvent(new Event("input", { bubbles: true }));
    });

    const saveBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.save),
    );
    await act(async () => {
      saveBtn?.click();
      await Promise.resolve();
    });

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Tokyo Cash",
        currency: "JPY",
      }),
    );
    act(() => root.unmount());
  });

  it("AccountsView shows dual native + ≈ base balance for foreign accounts and opens AccountDetailView", async () => {
    const accJPY: AccountDTO = {
      ...accBank,
      id: "acc-jpy",
      name: "JPY Wallet",
      currency: "JPY",
      balance: 120000,
      balance_native: 120000,
      balance_base: 28400,
    };
    jest.spyOn(accountService, "get").mockResolvedValue(accJPY);
    jest.spyOn(accountService, "getBalance").mockResolvedValue({
      account_id: "acc-jpy",
      currency: "JPY",
      base_currency: "THB",
      display: "native",
      amount: 120000,
      balance_native: 120000,
      balance_base: 28400,
    });
    jest.spyOn(accountService, "listTransactions").mockResolvedValue({
      items: [],
      summary: {
        native_total_income: 120000,
        native_total_expense: 0,
        native_balance: 120000,
        base_total_income: 28400,
        base_total_expense: 0,
        base_balance: 28400,
      },
    });

    const vm: AccountsViewModel = {
      accounts: [accMain, accJPY],
      archivedAccounts: [],
      allAccounts: [accMain, accJPY],
      defaultAccount: accMain,
      loading: false,
      error: null,
      showDefaultAccountToast: false,
      dismissDefaultAccountToast: jest.fn(),
      clearError: jest.fn(),
      refresh: jest.fn(async () => {}),
      addAccount: jest.fn(async () => true),
      editAccount: jest.fn(async () => true),
      archiveAccount: jest.fn(async () => true),
      setDefaultAccount: jest.fn(async () => true),
      canArchive: (a) => !a.is_default && !a.is_archived,
    };

    const container = document.createElement("div");
    const root = createRoot(container);
    act(() => {
      root.render(
        React.createElement(AccountsView, {
          vm,
          currency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
        }),
      );
    });

    expect(container.textContent).toContain("120,000");
    expect(container.textContent).toContain("28,400");

    const detailBtns = Array.from(container.querySelectorAll("button")).filter(
      (b) => b.querySelector('[data-icon="chevron-right"]'),
    ) as HTMLButtonElement[];
    const detailBtn = detailBtns[1];
    expect(detailBtn).toBeDefined();
    await act(async () => {
      detailBtn?.click();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(container.textContent).toContain(
      t.balanceInTemplate.replace("{currency}", "JPY"),
    );
    expect(container.textContent).toContain(
      t.showInBaseTemplate.replace("{base}", "THB"),
    );
    act(() => root.unmount());
    jest.restoreAllMocks();
  });

  it("TransactionFormModal locks currency to selected account and previews live FX conversion", async () => {
    jest.spyOn(fxService, "fetchExchangeRate").mockResolvedValue({
      from: "JPY",
      to: "THB",
      rate: 0.24,
      date: "2026-12-16",
    });
    const accJPY: AccountDTO = {
      ...accBank,
      id: "acc-jpy",
      name: "JPY Wallet",
      currency: "JPY",
      balance: 10000,
    };

    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => {
      root.render(
        React.createElement(TransactionFormModal, {
          visible: true,
          editing: null,
          categories: [
            {
              id: "c1",
              user_id: "u1",
              name: "Food",
              type: "expense",
              icon: "",
            },
          ],
          accounts: [accMain, accJPY],
          defaultAccountId: "acc-1",
          baseCurrency: "THB",
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
          onSubmit: jest.fn(async () => true),
        }),
      );
    });

    expect(container.textContent).toContain(t.currencyLockedToAccount);

    const jpyAccountBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === "JPY Wallet (JPY)",
    );
    await act(async () => {
      jpyAccountBtn?.click();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(container.textContent).toContain(t.exchangeRateLabel);
    expect(container.textContent).toContain("1 JPY → THB");
    act(() => root.unmount());
    jest.restoreAllMocks();
  });

  it("AccountFilterChips displays Totals in {currency} tag and Show in {base} toggle", async () => {
    const accJPY: AccountDTO = {
      ...accBank,
      id: "acc-jpy",
      name: "JPY Wallet",
      currency: "JPY",
    };
    const container = document.createElement("div");
    const root = createRoot(container);

    await act(async () => {
      root.render(
        React.createElement(AccountFilterChips, {
          accounts: [accMain, accJPY],
          selectedId: "acc-jpy",
          onSelect: jest.fn(),
          baseCurrency: "THB",
          theme: LIGHT_THEME,
          t,
        }),
      );
      await Promise.resolve();
    });

    expect(container.textContent).toContain(
      t.totalsInTemplate.replace("{currency}", "JPY"),
    );
    const toggleBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === t.showInBaseTemplate.replace("{base}", "THB"),
    );
    expect(toggleBtn).toBeDefined();

    await act(async () => {
      toggleBtn?.click();
      await Promise.resolve();
    });

    expect(container.textContent).toContain(
      t.totalsInTemplate.replace("{currency}", "THB"),
    );
    act(() => root.unmount());
  });
});
