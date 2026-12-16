import React, { act } from "react";
import { createRoot } from "react-dom/client";
import type { ImportViewModel } from "../../hooks/useImport";
import type { AccountDTO } from "../../types/account";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";
import { ImportSheet } from "../ImportSheet";
import { TripDetailView } from "../../views/TripDetailView";
import * as useTripDetailHook from "../../hooks/useTripDetail";
import * as useTripTransactionsHook from "../../hooks/useTripTransactions";
import * as useTripMembersHook from "../../hooks/useTripMembers";
import * as useTripOwnershipHook from "../../hooks/useTripOwnership";
import * as useTripBudgetsHook from "../../hooks/useTripBudgets";
import * as useSettleUpHook from "../../hooks/useSettleUp";
import * as useDisplayCurrencyHook from "../../hooks/useDisplayCurrency";
import * as useTripExportHook from "../../hooks/useTripExport";

jest.mock("expo-document-picker", () => ({
  getDocumentAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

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

jest.mock("../SkeletonRows", () => ({ SkeletonRows: () => null }));
jest.mock("../BarChart", () => ({ BarChart: () => null }));
jest.mock("../DatePickerField", () => ({ DatePickerField: () => null }));
jest.mock("../CreateTripSheet", () => ({ CreateTripSheet: () => null }));
jest.mock("../InviteMemberSheet", () => ({ InviteMemberSheet: () => null }));
jest.mock("../TransferOwnershipSheet", () => ({
  TransferOwnershipSheet: () => null,
}));
jest.mock("../TripBudgetFormSheet", () => ({ TripBudgetFormSheet: () => null }));
jest.mock("../TripExportSheet", () => ({ TripExportSheet: () => null }));
jest.mock("../TripTransactionDetailSheet", () => ({
  TripTransactionDetailSheet: () => null,
}));
jest.mock("../TransactionFormModal", () => ({
  TransactionFormModal: () => null,
}));

describe("Phase 3 ImportSheet & Trip import restriction UI", () => {
  const t = getTranslations("en");
  const baseVm = (overrides: Partial<ImportViewModel> = {}): ImportViewModel => ({
    file: null,
    format: "csv",
    setFormat: jest.fn(),
    targetAccountId: "acc-1",
    setTargetAccountId: jest.fn(),
    autoCreateCategories: true,
    setAutoCreateCategories: jest.fn(),
    preview: null,
    result: null,
    loading: false,
    error: null,
    online: true,
    pickFile: jest.fn(async () => {}),
    selectFile: jest.fn(),
    runPreview: jest.fn(async () => null),
    runCommit: jest.fn(async () => null),
    downloadTemplate: jest.fn(async () => true),
    reset: jest.fn(),
    ...overrides,
  });

  const accMain: AccountDTO = {
    id: "acc-1",
    user_id: "u1",
    name: "Main",
    kind: "cash",
    currency: "THB",
    opening_balance: 0,
    balance: 100,
    is_default: true,
    is_archived: false,
    color: "#1B7A82",
  };

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("checks i18n EN/TH parity and keeps Import disabled until preview has valid_rows > 0", () => {
    const th = getTranslations("th");
    expect(Object.keys(th).sort()).toEqual(Object.keys(t).sort());

    const container = document.createElement("div");
    const root = createRoot(container);

    // State 1: no file picked -> Preview & Import disabled
    act(() => {
      root.render(
        React.createElement(ImportSheet, {
          visible: true,
          mode: "personal",
          vm: baseVm(),
          accounts: [accMain],
          lang: "en",
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
        }),
      );
    });
    let buttons = Array.from(container.querySelectorAll("button"));
    let importBtn = buttons.find((b) =>
      b.textContent?.includes(t.importAction),
    ) as HTMLButtonElement | undefined;
    expect(importBtn?.disabled).toBe(true);
    const csvTplBtn = buttons.find((b) =>
      b.textContent?.includes(t.downloadCSVTemplate),
    );
    const jsonTplBtn = buttons.find((b) =>
      b.textContent?.includes(t.downloadJSONTemplate),
    );
    expect(csvTplBtn).toBeDefined();
    expect(jsonTplBtn).toBeDefined();

    // State 2: file picked + preview valid_rows === 0 -> Import still disabled, Nothing to import shown
    act(() => {
      root.render(
        React.createElement(ImportSheet, {
          visible: true,
          mode: "personal",
          vm: baseVm({
            file: { name: "empty.csv", content: "" },
            preview: {
              dry_run: true,
              total_rows: 1,
              valid_rows: 0,
              duplicate_rows: 0,
              invalid_rows: [{ row: 1, reason: "date must be YYYY-MM-DD" }],
              would_create: { transactions: 0, categories: 0, accounts: 0 },
              created: 0,
              skipped_duplicates: 0,
            },
          }),
          accounts: [accMain],
          lang: "en",
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
        }),
      );
    });
    expect(container.textContent).toContain(t.nothingToImport);
    expect(container.textContent).toContain("Row 1: date must be YYYY-MM-DD");
    importBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes(t.importAction),
    ) as HTMLButtonElement | undefined;
    expect(importBtn?.disabled).toBe(true);

    // State 3: valid_rows > 0 -> Import enabled, clicking invokes runCommit
    const runCommit = jest.fn(async () => null);
    act(() => {
      root.render(
        React.createElement(ImportSheet, {
          visible: true,
          mode: "personal",
          vm: baseVm({
            file: { name: "ok.csv", content: "x" },
            runCommit,
            preview: {
              dry_run: true,
              total_rows: 1,
              valid_rows: 1,
              duplicate_rows: 0,
              would_create: { transactions: 1, categories: 0, accounts: 0 },
              sample: [
                {
                  row: 1,
                  date: "2026-12-01",
                  type: "expense",
                  currency: "THB",
                  original_amount: 50,
                  exchange_rate: 1,
                  base_amount: 50,
                  category_name: "Food",
                  note: "Lunch",
                },
              ],
              created: 0,
              skipped_duplicates: 0,
            },
          }),
          accounts: [accMain],
          lang: "en",
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
        }),
      );
    });
    importBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes(t.importAction),
    ) as HTMLButtonElement | undefined;
    expect(importBtn?.disabled).toBe(false);
    act(() => importBtn?.click());
    expect(runCommit).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });

  it("disables actions when offline and expands failed row details after commit", () => {
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(ImportSheet, {
          visible: true,
          mode: "personal",
          vm: baseVm({
            online: false,
            file: { name: "ok.csv", content: "x" },
            result: {
              dry_run: false,
              total_rows: 2,
              valid_rows: 1,
              duplicate_rows: 0,
              would_create: { transactions: 1, categories: 0, accounts: 0 },
              created: 1,
              skipped_duplicates: 0,
              failed: [{ row: 2, reason: "currency mismatch" }],
            },
          }),
          accounts: [accMain],
          lang: "en",
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
        }),
      );
    });

    expect(container.textContent).toContain(t.importRequiresConnection);
    expect(container.textContent).toContain(t.importComplete);

    const previewBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.previewLabel),
    ) as HTMLButtonElement | undefined;
    expect(previewBtn?.disabled).toBe(true);

    const expandBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.someRowsFailedExpand),
    );
    expect(expandBtn).toBeDefined();
    act(() => expandBtn?.click());
    expect(container.textContent).toContain("Row 2: currency mismatch");
    act(() => root.unmount());
  });

  it("TripDetailView Settings shows Import trip transactions only for non-ended trip", () => {
    const mockTrip = (isEnded: boolean) => ({
      id: "t1",
      owner_user_id: "u-member-1",
      name: "Kyoto",
      start_date: "2026-12-01",
      end_date: null,
      base_currency: "THB",
      budget_amount: null,
      is_active: true,
      ended_at: isEnded ? "2026-12-02T00:00:00Z" : null,
      is_ended: isEnded,
      can_add_transactions: !isEnded,
      members: [
        {
          id: "m1",
          trip_id: "t1",
          user_id: "u-member-1",
          role: "member" as const,
          status: "accepted" as const,
          invited_by_user_id: null,
          invited_email: "m@example.com",
          joined_at: "2026-12-01T00:00:00Z",
        },
      ],
      totals: { spent_base: 0, income_base: 0, net_base: 0, txn_count: 0 },
      member_count: 1,
    });

    const setupMocks = (isEnded: boolean) => {
      jest.spyOn(useTripDetailHook, "useTripDetail").mockReturnValue({
        detail: mockTrip(isEnded),
        loading: false,
        error: null,
        isEnded,
        canAddTransactions: !isEnded,
        refresh: jest.fn(async () => {}),
        updateTrip: jest.fn(async () => true),
        deleteTrip: jest.fn(async () => true),
      });
      jest.spyOn(useTripTransactionsHook, "useTripTransactions").mockReturnValue({
        items: [],
        loading: false,
        error: null,
        from: "",
        to: "",
        setFrom: jest.fn(),
        setTo: jest.fn(),
        refresh: jest.fn(async () => {}),
        addTransaction: jest.fn(async () => true),
        editTransaction: jest.fn(async () => true),
        deleteTransaction: jest.fn(async () => true),
        lookupRate: jest.fn(async () => 1),
        realtimeStatus: "live",
      } as any);
      jest.spyOn(useTripMembersHook, "useTripMembers").mockReturnValue({
        busy: false,
        error: null,
        clearError: jest.fn(),
        inviteMember: jest.fn(async () => true),
        removeMember: jest.fn(async () => true),
      } as any);
      jest.spyOn(useTripOwnershipHook, "useTripOwnership").mockReturnValue({
        busy: false,
        error: null,
        confirming: null,
        setConfirming: jest.fn(),
        clearError: jest.fn(),
        transferOwnership: jest.fn(async () => true),
        leaveTrip: jest.fn(async () => true),
        endTrip: jest.fn(async () => true),
      });
      jest.spyOn(useTripBudgetsHook, "useTripBudgets").mockReturnValue({
        items: [],
        overall: null,
        categories: [],
        loading: false,
        error: null,
        canEdit: false,
        refresh: jest.fn(async () => {}),
        invalidateAndRefresh: jest.fn(async () => {}),
        createBudget: jest.fn(async () => true),
        updateBudget: jest.fn(async () => true),
        deleteBudget: jest.fn(async () => true),
      } as any);
      jest.spyOn(useSettleUpHook, "useSettleUp").mockReturnValue({
        data: null,
        loading: false,
        error: null,
        refresh: jest.fn(async () => {}),
        invalidateAndRefresh: jest.fn(async () => {}),
      });
      jest.spyOn(useDisplayCurrencyHook, "useDisplayCurrency").mockReturnValue({
        displayCurrency: "THB",
        rate: 1,
        loading: false,
        error: null,
        setDisplayCurrency: jest.fn(),
        getRate: jest.fn(async () => 1),
        convertBase: (x: number) => x,
      });
      jest.spyOn(useTripExportHook, "useTripExport").mockReturnValue({
        format: "csv",
        setFormat: jest.fn(),
        useDateRange: false,
        setUseDateRange: jest.fn(),
        fromDate: "",
        toDate: "",
        setFromDate: jest.fn(),
        setToDate: jest.fn(),
        busy: false,
        error: null,
        successMessage: null,
        lastFilename: null,
        clearFeedback: jest.fn(),
        runExport: jest.fn(async () => true),
      });
    };

    const container = document.createElement("div");
    const root = createRoot(container);

    // Non-ended trip -> Settings tab shows Import trip transactions
    setupMocks(false);
    act(() => {
      root.render(
        React.createElement(TripDetailView, {
          tripId: "t1",
          currentUserId: "u-member-1",
          categories: [],
          defaultDisplayCurrency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
          onBack: jest.fn(),
          onTripChanged: jest.fn(),
        }),
      );
    });
    const settingsTab = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.navSettings),
    );
    act(() => settingsTab?.click());
    expect(container.textContent).toContain(t.importTripTransactions);

    // Ended trip -> Settings tab hides Import trip transactions
    jest.restoreAllMocks();
    setupMocks(true);
    act(() => {
      root.render(
        React.createElement(TripDetailView, {
          tripId: "t1",
          currentUserId: "u-member-1",
          categories: [],
          defaultDisplayCurrency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
          onBack: jest.fn(),
          onTripChanged: jest.fn(),
        }),
      );
    });
    const settingsTabEnded = Array.from(
      container.querySelectorAll("button"),
    ).find((b) => b.textContent?.includes(t.navSettings));
    act(() => settingsTabEnded?.click());
    expect(container.textContent).not.toContain(t.importTripTransactions);
    act(() => root.unmount());
  });
});
