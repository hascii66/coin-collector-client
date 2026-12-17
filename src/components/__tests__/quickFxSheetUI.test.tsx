import React, { act } from "react";
import { createRoot } from "react-dom/client";
import type { QuickFxViewModel } from "../../hooks/useQuickFx";
import { STATIC_FX_CURRENCIES } from "../../services/fxService";
import { formatCurrency } from "../../utils/format";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";
import { QuickFxSheet } from "../QuickFxSheet";
import { NavigationShell } from "../TabBar";
import { TransactionFormModal } from "../TransactionFormModal";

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
  DatePickerField: ({ label }: any) =>
    require("react").createElement("div", null, label),
}));

jest.mock("../../hooks/useFxRate", () => ({
  useFxRate: () => ({
    loading: false,
    error: null,
    lookup: jest.fn(async () => 0.24),
    clearError: jest.fn(),
  }),
}));

function makeQuickFxVm(
  overrides: Partial<QuickFxViewModel> = {},
): QuickFxViewModel {
  return {
    visible: true,
    open: jest.fn(),
    openWithPrefill: jest.fn(),
    close: jest.fn(),
    fromCurrency: "JPY",
    toCurrency: "THB",
    setFromCurrency: jest.fn(),
    setToCurrency: jest.fn(),
    swapCurrencies: jest.fn(),
    useBaseCurrency: jest.fn(),
    reverseCurrencies: jest.fn(),
    amountText: "10000",
    setAmountText: jest.fn(),
    setQuickAmount: jest.fn(),
    currencies: STATIC_FX_CURRENCIES,
    result: {
      from: "JPY",
      to: "THB",
      amount: 10000,
      rate: 0.24,
      converted: 2400,
      rate_date: "2026-01-15",
      source: "frankfurter.app",
    },
    rateDate: "2026-01-15",
    source: "frankfurter.app",
    stale: false,
    loading: false,
    error: null,
    copied: false,
    copyResult: jest.fn(async () => {}),
    retry: jest.fn(),
    ...overrides,
  };
}

describe("QuickFxSheet, global triggers & i18n", () => {
  const t = getTranslations("en");

  it("renders converted result, swap button, quick-amount chips, stale badge, and copy action", () => {
    const vm = makeQuickFxVm({ stale: true });
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(QuickFxSheet, {
          vm,
          baseCurrency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
        }),
      );
    });

    const text = container.textContent ?? "";
    expect(text).toContain(t.quickFx);
    expect(text).toContain(formatCurrency(10000, "JPY", "en"));
    expect(text).toContain(formatCurrency(2400, "THB", "en"));
    expect(text).toContain("1 JPY = 0.24 THB");
    expect(text).toContain("rate dated 2026-01-15");
    expect(text).toContain("Source: frankfurter.app");
    expect(text).toContain(t.cachedOutdatedLabel);

    const buttons = () =>
      Array.from(container.querySelectorAll('button, [role="button"]')) as HTMLElement[];

    const swapBtn = buttons().find((el) => el.textContent?.includes(t.fxSwap));
    expect(swapBtn).toBeTruthy();
    act(() => {
      swapBtn!.click();
    });
    expect(vm.swapCurrencies).toHaveBeenCalledTimes(1);

    const chip1000 = buttons().find((el) => el.textContent?.includes("1,000 JPY"));
    expect(chip1000).toBeTruthy();
    act(() => {
      chip1000!.click();
    });
    expect(vm.setQuickAmount).toHaveBeenCalledWith(1000);

    const copyBtn = buttons().find((el) => el.textContent?.includes(t.copyResult));
    expect(copyBtn).toBeTruthy();
    act(() => {
      copyBtn!.click();
    });
    expect(vm.copyResult).toHaveBeenCalled();

    act(() => root.unmount());
  });

  it("filters currency picker by code or name and updates selected currency", () => {
    const vm = makeQuickFxVm();
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(QuickFxSheet, {
          vm,
          baseCurrency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
        }),
      );
    });

    const buttons = () =>
      Array.from(container.querySelectorAll('button, [role="button"]')) as HTMLElement[];

    const fromBtn = buttons().find((el) => el.textContent?.trim() === "JPY");
    expect(fromBtn).toBeTruthy();
    act(() => {
      fromBtn!.click();
    });

    const searchInput = container.querySelector(
      `input[placeholder="${t.searchCurrenciesPlaceholder}"]`,
    ) as HTMLInputElement;
    expect(searchInput).toBeTruthy();

    act(() => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      setter?.call(searchInput, "British");
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
      searchInput.dispatchEvent(new Event("change", { bubbles: true }));
    });

    const gbpChip = buttons().find((el) =>
      el.textContent?.includes("GBP · British Pound"),
    );
    expect(gbpChip).toBeTruthy();
    const jpyChipAfterFilter = buttons().find((el) =>
      el.textContent?.includes("JPY · Japanese Yen"),
    );
    expect(jpyChipAfterFilter).toBeUndefined();

    act(() => {
      gbpChip!.click();
    });
    expect(vm.setFromCurrency).toHaveBeenCalledWith("GBP");

    act(() => root.unmount());
  });

  it("opens Quick FX from desktop sidebar header button", () => {
    const onOpenQuickFx = jest.fn();
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(NavigationShell, {
          active: "transactions",
          onSelect: jest.fn(),
          onQuickAdd: jest.fn(),
          isDesktop: true,
          theme: LIGHT_THEME,
          t,
          userEmail: "u@example.com",
          currency: "THB",
          firstDayOfMonth: 1,
          onOpenQuickFx,
        }),
      );
    });

    const icon = container.querySelector('[data-icon="quick-fx"]');
    const btn = icon?.closest('button, [role="button"]') as HTMLElement | null;
    expect(btn).toBeTruthy();
    act(() => {
      btn!.click();
    });
    expect(onOpenQuickFx).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });

  it("opens Quick FX pre-filled when tapping conversion preview in personal & trip TransactionFormModal", () => {
    const onOpenQuickFx = jest.fn();
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TransactionFormModal, {
          visible: true,
          editing: {
            id: "tx1",
            user_id: "u1",
            type: "expense",
            amount: 240,
            original_amount: 1000,
            currency: "JPY",
            exchange_rate: 0.24,
            base_amount: 240,
            category: "Food",
            date: "2026-01-15",
            note: "Ramen",
            created_at: "2026-01-15T00:00:00Z",
          },
          categories: [{ id: "c1", name: "Food", color: "#22AA66" }],
          baseCurrency: "THB",
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
          onSubmit: jest.fn(async () => true),
          onOpenQuickFx,
        }),
      );
    });

    const previewBtn = Array.from(
      container.querySelectorAll('button, [role="button"]'),
    ).find((el) => el.textContent?.includes("≈")) as HTMLElement;
    expect(previewBtn).toBeTruthy();
    act(() => {
      previewBtn.click();
    });
    expect(onOpenQuickFx).toHaveBeenCalledWith("JPY", "THB", 1000);

    // Verify tripMode also opens Quick FX pre-filled
    onOpenQuickFx.mockClear();
    act(() => {
      root.render(
        React.createElement(TransactionFormModal, {
          visible: true,
          editing: null,
          categories: [{ id: "c1", name: "Food", color: "#22AA66" }],
          baseCurrency: "THB",
          tripMode: true,
          tripBaseCurrency: "THB",
          editingTripTxn: {
            id: "tt1",
            trip_id: "t1",
            user_id: "u1",
            paid_by_user_id: "u1",
            type: "expense",
            currency: "USD",
            original_amount: 50,
            exchange_rate: 35,
            base_amount: 1750,
            category_name: "Food",
            note: "Taxi",
            date: "2026-01-15",
            created_at: "2026-01-15T00:00:00Z",
            updated_at: "2026-01-15T00:00:00Z",
          },
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
          onSubmitTrip: jest.fn(async () => true),
          onOpenQuickFx,
        }),
      );
    });

    const tripPreviewBtn = Array.from(
      container.querySelectorAll('button, [role="button"]'),
    ).find((el) => el.textContent?.includes("≈")) as HTMLElement;
    expect(tripPreviewBtn).toBeTruthy();
    act(() => {
      tripPreviewBtn.click();
    });
    expect(onOpenQuickFx).toHaveBeenCalledWith("USD", "THB", 50);
    act(() => root.unmount());
  });

  it("has complete EN and TH translations for all Quick FX keys", () => {
    const en = getTranslations("en");
    const th = getTranslations("th");
    const keys: (keyof typeof en)[] = [
      "quickFx",
      "convertCurrency",
      "fxFrom",
      "fxTo",
      "fxSwap",
      "useMyBaseCurrency",
      "fxReverse",
      "fxConverted",
      "fxRate",
      "rateDatedTemplate",
      "sourceTemplate",
      "cachedOutdatedLabel",
      "copyResult",
      "copiedLabel",
      "currencyNotSupported",
      "rateUnavailableRetry",
      "rateEquationTemplate",
      "approxConvertedTemplate",
      "fxAmountLabel",
      "enterAnAmount",
      "searchCurrenciesPlaceholder",
    ];
    for (const k of keys) {
      expect(typeof en[k]).toBe("string");
      expect(en[k].length).toBeGreaterThan(0);
      expect(typeof th[k]).toBe("string");
      expect(th[k].length).toBeGreaterThan(0);
    }
  });
});
