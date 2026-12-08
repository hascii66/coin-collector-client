import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { TripDetailView } from "../../views/TripDetailView";
import { useTripDetail } from "../../hooks/useTripDetail";
import { useTripTransactions } from "../../hooks/useTripTransactions";
import { useTripMembers } from "../../hooks/useTripMembers";
import { useDisplayCurrency } from "../../hooks/useDisplayCurrency";
import { useTripBudgets } from "../../hooks/useTripBudgets";
import { useSettleUp } from "../../hooks/useSettleUp";
import { LIGHT_THEME } from "../../utils/theme";
import { getTranslations } from "../../utils/i18n";
import type { TripDetail, TripMember } from "../../types/trip";

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

jest.mock("../CategoryIcon", () => ({ CategoryIcon: () => null }));
jest.mock("../SkeletonRows", () => ({ SkeletonRows: () => null }));
jest.mock("../DatePickerField", () => ({
  DatePickerField: ({ value, onChangeText }: any) =>
    require("react").createElement("input", {
      value,
      onChange: (e: any) => onChangeText?.(e.target.value),
    }),
}));
jest.mock("../BottomSheet", () => ({
  BottomSheet: ({ visible, children, footer }: any) =>
    visible
      ? require("react").createElement("div", null, children, footer)
      : null,
}));

jest.mock("../../hooks/useTripDetail", () => {
  const actual = jest.requireActual("../../hooks/useTripDetail");
  return { ...actual, useTripDetail: jest.fn() };
});
jest.mock("../../hooks/useTripTransactions", () => ({
  useTripTransactions: jest.fn(),
}));
jest.mock("../../hooks/useTripMembers", () => ({
  useTripMembers: jest.fn(),
}));
jest.mock("../../hooks/useDisplayCurrency", () => ({
  useDisplayCurrency: jest.fn(),
}));
jest.mock("../../hooks/useTripBudgets", () => ({
  useTripBudgets: jest.fn(),
}));
jest.mock("../../hooks/useSettleUp", () => ({
  useSettleUp: jest.fn(),
}));
jest.mock("../../services/tripService", () => ({
  tripService: {
    transferOwnership: jest.fn(),
    leaveTrip: jest.fn(),
    endTrip: jest.fn(),
  },
}));

const mockedDetail = useTripDetail as jest.MockedFunction<typeof useTripDetail>;
const mockedTxns = useTripTransactions as jest.MockedFunction<
  typeof useTripTransactions
>;
const mockedMembers = useTripMembers as jest.MockedFunction<
  typeof useTripMembers
>;
const mockedDisplay = useDisplayCurrency as jest.MockedFunction<
  typeof useDisplayCurrency
>;
const mockedBudgets = useTripBudgets as jest.MockedFunction<
  typeof useTripBudgets
>;
const mockedSettle = useSettleUp as jest.MockedFunction<typeof useSettleUp>;

const mOwner: TripMember = {
  id: "m1",
  trip_id: "trip-1",
  user_id: "u1",
  role: "owner",
  status: "accepted",
  invited_by_user_id: null,
  invited_email: "alice@test.com",
  display_name: "Alice",
  joined_at: null,
};

const mPeer: TripMember = {
  id: "m2",
  trip_id: "trip-1",
  user_id: "u2",
  role: "member",
  status: "accepted",
  invited_by_user_id: "u1",
  invited_email: "bob@test.com",
  display_name: "Bob",
  joined_at: null,
};

const detail: TripDetail = {
  id: "trip-1",
  owner_user_id: "u1",
  name: "Kyoto",
  start_date: "2026-04-01",
  end_date: "2026-04-10",
  base_currency: "THB",
  budget_amount: 10000,
  is_active: true,
  is_ended: false,
  can_add_transactions: true,
  members: [mOwner, mPeer],
  totals: { spent_base: 3000, income_base: 0, net_base: -3000, txn_count: 2 },
  member_count: 2,
};

describe("Phase B Trip Budgets & Settle-up UI", () => {
  const t = getTranslations("en");

  beforeEach(() => {
    jest.clearAllMocks();
    mockedDetail.mockReturnValue({
      detail,
      members: detail.members,
      isEnded: false,
      canAddTransactions: true,
      loading: false,
      error: null,
      realtimeStatus: "live",
      refresh: jest.fn(async () => {}),
      updateTrip: jest.fn(async () => true),
      deleteTrip: jest.fn(async () => true),
    });
    mockedTxns.mockReturnValue({
      items: [],
      loading: false,
      error: null,
      from: "",
      to: "",
      setFrom: jest.fn(),
      setTo: jest.fn(),
      clearFilters: jest.fn(),
      refresh: jest.fn(async () => {}),
      createTransaction: jest.fn(async () => true),
      updateTransaction: jest.fn(async () => true),
      deleteTransaction: jest.fn(async () => true),
    });
    mockedMembers.mockReturnValue({
      busy: false,
      error: null,
      clearError: jest.fn(),
      invite: jest.fn(async () => true),
      remove: jest.fn(async () => true),
    });
    // Convert THB -> USD at 0.03 so 1000 THB = $30.00
    mockedDisplay.mockReturnValue({
      displayCurrency: "USD",
      setDisplayCurrency: jest.fn(),
      rateToDisplay: 0.03,
      rateLoading: false,
      convertBase: (n: number) => Math.round(n * 0.03 * 100) / 100,
      getRate: jest.fn(async () => 0.03),
    });
    mockedBudgets.mockReturnValue({
      items: [
        {
          id: "tb-1",
          trip_id: "trip-1",
          category_id: null,
          name: "Overall",
          color: "",
          budget: 10000,
          spent_base: 3000,
          remaining: 7000,
          percentage: 30,
        },
        {
          id: "tb-2",
          trip_id: "trip-1",
          category_id: "c1",
          name: "Food",
          color: "#FF6B6B",
          budget: 2000,
          spent_base: 1850,
          remaining: 150,
          percentage: 92.5,
        },
      ],
      overall: null,
      categoryBudgets: [
        {
          id: "tb-2",
          trip_id: "trip-1",
          category_id: "c1",
          name: "Food",
          color: "#FF6B6B",
          budget: 2000,
          spent_base: 1850,
          remaining: 150,
          percentage: 92.5,
        },
      ],
      totalBudgeted: 10000,
      totalSpent: 3000,
      loading: false,
      saving: false,
      error: null,
      clearError: jest.fn(),
      refresh: jest.fn(async () => {}),
      invalidateAndRefresh: jest.fn(async () => {}),
      createBudget: jest.fn(async () => true),
      updateBudget: jest.fn(async () => true),
      deleteBudget: jest.fn(async () => true),
    });
    mockedSettle.mockReturnValue({
      data: {
        trip_id: "trip-1",
        base_currency: "THB",
        total_spent: 2000,
        balances: [
          {
            user_id: "u1",
            display_name: "Alice",
            paid_by_total: 2000,
            share: 1000,
            balance: 1000,
          },
          {
            user_id: "u2",
            display_name: "Bob",
            paid_by_total: 0,
            share: 1000,
            balance: -1000,
          },
        ],
        transfers: [
          { from_user_id: "u2", to_user_id: "u1", amount_base: 1000 },
        ],
      },
      loading: false,
      error: null,
      refresh: jest.fn(async () => {}),
      invalidateAndRefresh: jest.fn(async () => {}),
    });
  });

  it("renders Budgets tab with Spent of Total Budgeted, category rows, and owner CTA", () => {
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TripDetailView, {
          tripId: "trip-1",
          currentUserId: "u1",
          categories: [],
          defaultDisplayCurrency: "USD",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
          onBack: jest.fn(),
          onTripChanged: jest.fn(),
        }),
      );
    });

    const budgetsTab = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.navBudgets),
    );
    act(() => budgetsTab?.click());

    const text = container.textContent || "";
    expect(text).toContain(t.tripActiveBadge);
    expect(text).toContain(t.spentOfTotalBudgeted);
    expect(text).toContain("Food");
    expect(text).toContain(t.addTripBudget);

    act(() => root.unmount());
  });

  it("renders Settle-up transfer list with display-currency conversion and empty state", () => {
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TripDetailView, {
          tripId: "trip-1",
          currentUserId: "u1",
          categories: [],
          defaultDisplayCurrency: "USD",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
          onBack: jest.fn(),
          onTripChanged: jest.fn(),
        }),
      );
    });

    const settleTab = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.settleUpTab),
    );
    act(() => settleTab?.click());

    const text = container.textContent || "";
    expect(text).toContain("Bob → Alice");
    expect(text).toContain("$30.00");

    // Empty state when transfers is empty
    mockedSettle.mockReturnValue({
      data: {
        trip_id: "trip-1",
        base_currency: "THB",
        total_spent: 0,
        balances: [],
        transfers: [],
      },
      loading: false,
      error: null,
      refresh: jest.fn(async () => {}),
      invalidateAndRefresh: jest.fn(async () => {}),
    });

    act(() => {
      root.render(
        React.createElement(TripDetailView, {
          tripId: "trip-1",
          currentUserId: "u1",
          categories: [],
          defaultDisplayCurrency: "USD",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
          onBack: jest.fn(),
          onTripChanged: jest.fn(),
        }),
      );
    });
    expect(container.textContent).toContain(t.nothingToSettle);

    // Status pill renders "Live (other tab)" when BroadcastChannel sibling is live
    mockedDetail.mockReturnValue({
      detail,
      members: detail.members,
      isEnded: false,
      canAddTransactions: true,
      loading: false,
      error: null,
      realtimeStatus: "live_other_tab",
      refresh: jest.fn(async () => {}),
      updateTrip: jest.fn(async () => true),
      deleteTrip: jest.fn(async () => true),
    });
    act(() => {
      root.render(
        React.createElement(TripDetailView, {
          tripId: "trip-1",
          currentUserId: "u1",
          categories: [],
          defaultDisplayCurrency: "USD",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
          onBack: jest.fn(),
          onTripChanged: jest.fn(),
        }),
      );
    });
    expect(container.textContent).toContain(t.realtimeLiveOtherTab);

    act(() => root.unmount());
  });
});
