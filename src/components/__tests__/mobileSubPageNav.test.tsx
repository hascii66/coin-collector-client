import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { isMobileSubPageRoute } from "../TabBar";
import { CategoriesView } from "../../views/CategoriesView";
import { BudgetsView } from "../../views/BudgetsView";
import { SearchView } from "../../views/SearchView";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

jest.mock("../BottomSheet", () => ({
  BottomSheet: ({ visible, title, children }: any) =>
    visible
      ? require("react").createElement("div", null, title, children)
      : null,
}));

jest.mock("../DatePickerField", () => ({
  DatePickerField: ({ label }: any) =>
    require("react").createElement("div", null, label),
}));

jest.mock("../TransactionDetailPanel", () => ({
  TransactionDetailPanel: () => null,
}));

describe("Mobile full-screen sub-page navigation", () => {
  const t = getTranslations("en");

  it("hides bottom nav only on pushed sub-pages and keeps it on root mobile tabs", () => {
    // Root mobile tabs keep bottom bar
    expect(isMobileSubPageRoute("transactions", null, false, false)).toBe(
      false,
    );
    expect(isMobileSubPageRoute("trips", null, false, false)).toBe(false);
    expect(isMobileSubPageRoute("reports", null, false, false)).toBe(false);
    expect(isMobileSubPageRoute("settings", null, false, false)).toBe(false);

    // Pushed sub-pages render as full-screen mobile pages without bottom menu
    expect(isMobileSubPageRoute("trips", "trip-1", false, false)).toBe(true);
    expect(isMobileSubPageRoute("settings", null, true, false)).toBe(true);
    expect(isMobileSubPageRoute("settings", null, false, true)).toBe(true);
    expect(isMobileSubPageRoute("categories", null, false, false)).toBe(true);
    expect(isMobileSubPageRoute("budgets", null, false, false)).toBe(true);
    expect(isMobileSubPageRoute("accounts", null, false, false)).toBe(true);
    expect(isMobileSubPageRoute("search", null, false, false)).toBe(true);
  });

  it("renders working mobile back buttons on CategoriesView, BudgetsView, and SearchView (hidden on desktop)", () => {
    const container = document.createElement("div");
    const root = createRoot(container);

    const catBack = jest.fn();
    act(() => {
      root.render(
        React.createElement(CategoriesView, {
          vm: {
            categories: [],
            loading: false,
            error: null,
            refresh: jest.fn(async () => {}),
            addCategory: jest.fn(async () => true),
            editCategory: jest.fn(async () => true),
            deleteCategory: jest.fn(async () => {}),
          },
          theme: LIGHT_THEME,
          t,
          isDesktop: false,
          onBack: catBack,
        }),
      );
    });
    const catBtn = container.querySelector(
      `[aria-label="${t.prev}"]`,
    ) as HTMLElement | null;
    expect(catBtn).not.toBeNull();
    act(() => {
      catBtn?.click();
    });
    expect(catBack).toHaveBeenCalledTimes(1);

    // Hidden on desktop
    act(() => {
      root.render(
        React.createElement(CategoriesView, {
          vm: {
            categories: [],
            loading: false,
            error: null,
            refresh: jest.fn(async () => {}),
            addCategory: jest.fn(async () => true),
            editCategory: jest.fn(async () => true),
            deleteCategory: jest.fn(async () => {}),
          },
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
          onBack: catBack,
        }),
      );
    });
    expect(container.querySelector(`[aria-label="${t.prev}"]`)).toBeNull();

    const budBack = jest.fn();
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
            createBudget: jest.fn(async () => true),
            updateBudget: jest.fn(async () => true),
            deleteBudget: jest.fn(async () => {}),
            clearError: jest.fn(),
          },
          categories: [],
          currency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: false,
          onBack: budBack,
        }),
      );
    });
    const budBtn = container.querySelector(
      `[aria-label="${t.prev}"]`,
    ) as HTMLElement | null;
    expect(budBtn).not.toBeNull();
    act(() => {
      budBtn?.click();
    });
    expect(budBack).toHaveBeenCalledTimes(1);

    const searchBack = jest.fn();
    act(() => {
      root.render(
        React.createElement(SearchView, {
          vm: {
            query: "",
            from: "",
            to: "",
            type: "",
            categoryId: "",
            minAmount: "",
            maxAmount: "",
            items: [],
            totalCount: 0,
            hasMore: false,
            loading: false,
            loadingMore: false,
            error: null,
            setQuery: jest.fn(),
            setFrom: jest.fn(),
            setTo: jest.fn(),
            setType: jest.fn(),
            setCategoryId: jest.fn(),
            setMinAmount: jest.fn(),
            setMaxAmount: jest.fn(),
            clearFilters: jest.fn(),
            loadMore: jest.fn(async () => {}),
            refresh: jest.fn(async () => {}),
            deleteTransaction: jest.fn(async () => {}),
          },
          categories: [],
          currency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: false,
          onEdit: jest.fn(),
          onBack: searchBack,
        }),
      );
    });
    const searchBtn = container.querySelector(
      `[aria-label="${t.prev}"]`,
    ) as HTMLElement | null;
    expect(searchBtn).not.toBeNull();
    act(() => {
      searchBtn?.click();
    });
    expect(searchBack).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });
});
