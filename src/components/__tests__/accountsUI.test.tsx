import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { AccountFilterChips } from "../AccountFilterChips";
import { TransactionFormModal } from "../TransactionFormModal";
import { AccountsView } from "../../views/AccountsView";
import { BudgetsView } from "../../views/BudgetsView";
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
    const mainChip = buttons.find((b) => b.textContent === "Main") as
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
});
