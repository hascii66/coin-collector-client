import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { TripDetailView } from "../../views/TripDetailView";
import { TripsListView } from "../../views/TripsListView";
import { PendingInvitesSheet } from "../PendingInvitesSheet";
import { TransactionFormModal } from "../TransactionFormModal";
import { useTripDetail } from "../../hooks/useTripDetail";
import { useTripTransactions } from "../../hooks/useTripTransactions";
import { useTripMembers } from "../../hooks/useTripMembers";
import { useDisplayCurrency } from "../../hooks/useDisplayCurrency";
import { LIGHT_THEME } from "../../utils/theme";
import { getTranslations } from "../../utils/i18n";
import type { TripDetail, TripMember } from "../../types/trip";

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

jest.mock("../CategoryIcon", () => ({
  CategoryIcon: () => null,
}));

jest.mock("../SkeletonRows", () => ({
  SkeletonRows: () => null,
}));

jest.mock("../DatePickerField", () => ({
  DatePickerField: ({ value, onChangeText }: any) =>
    require("react").createElement("input", {
      "data-testid": "date-input",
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
  return {
    ...actual,
    useTripDetail: jest.fn(),
  };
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
jest.mock("../../services/tripService", () => ({
  tripService: {
    transferOwnership: jest.fn(),
    leaveTrip: jest.fn(),
    endTrip: jest.fn(),
    listTripBudgets: jest.fn(async () => []),
    getSettleUp: jest.fn(async () => ({
      trip_id: "trip-1",
      base_currency: "THB",
      total_spent: 0,
      balances: [],
      transfers: [],
    })),
  },
}));

const mockedUseTripDetail = useTripDetail as jest.MockedFunction<
  typeof useTripDetail
>;
const mockedUseTripTransactions = useTripTransactions as jest.MockedFunction<
  typeof useTripTransactions
>;
const mockedUseTripMembers = useTripMembers as jest.MockedFunction<
  typeof useTripMembers
>;
const mockedUseDisplayCurrency = useDisplayCurrency as jest.MockedFunction<
  typeof useDisplayCurrency
>;

const ownerMember: TripMember = {
  id: "m1",
  trip_id: "trip-1",
  user_id: "u1",
  role: "owner",
  status: "accepted",
  invited_by_user_id: null,
  invited_email: "owner@test.com",
  display_name: "Owner",
  joined_at: "2026-04-01T00:00:00Z",
};

const peerMember: TripMember = {
  id: "m2",
  trip_id: "trip-1",
  user_id: "u2",
  role: "member",
  status: "accepted",
  invited_by_user_id: "u1",
  invited_email: "peer@test.com",
  display_name: "Peer",
  joined_at: "2026-04-01T01:00:00Z",
};

function makeDetail(overrides: Partial<TripDetail> = {}): TripDetail {
  return {
    id: "trip-1",
    owner_user_id: "u1",
    name: "Tokyo 2026",
    start_date: "2026-04-01",
    end_date: "2026-04-10",
    base_currency: "THB",
    budget_amount: 50000,
    is_active: true,
    is_ended: false,
    can_add_transactions: true,
    members: [ownerMember, peerMember],
    totals: { spent_base: 1000, income_base: 0, net_base: -1000, txn_count: 1 },
    member_count: 2,
    ...overrides,
  };
}

describe("Phase A Trip Lifecycle UI", () => {
  const t = getTranslations("en");

  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseTripTransactions.mockReturnValue({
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
    mockedUseTripMembers.mockReturnValue({
      busy: false,
      error: null,
      clearError: jest.fn(),
      invite: jest.fn(async () => true),
      remove: jest.fn(async () => true),
    });
    mockedUseDisplayCurrency.mockReturnValue({
      displayCurrency: "THB",
      setDisplayCurrency: jest.fn(),
      rateToDisplay: 1,
      rateLoading: false,
      convertBase: (n: number) => n,
      getRate: jest.fn(async () => 1),
    });
  });

  it("TripDetailView hides FAB & Invite button and shows Ended pill + read-only banner when !can_add_transactions", () => {
    const detail = makeDetail({
      ended_at: "2026-04-05T00:00:00Z",
      is_ended: true,
      can_add_transactions: false,
    });
    mockedUseTripDetail.mockReturnValue({
      detail,
      members: detail.members,
      isEnded: true,
      canAddTransactions: false,
      loading: false,
      error: null,
      realtimeStatus: "live",
      refresh: jest.fn(async () => {}),
      updateTrip: jest.fn(async () => true),
      deleteTrip: jest.fn(async () => true),
    });

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TripDetailView, {
          tripId: "trip-1",
          currentUserId: "u1",
          categories: [],
          defaultDisplayCurrency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: false,
          onBack: jest.fn(),
          onTripChanged: jest.fn(),
        }),
      );
    });

    const text = container.textContent || "";
    expect(text).toContain(t.tripEndedBadge);
    expect(text).toContain(t.tripEndedNoNewTxn);
    expect(text).not.toContain(t.inviteMember);
    expect(text).not.toContain(t.scanSlipTrip);

    const fab = container.querySelector(
      'button:has([data-icon="plus"])',
    ) as HTMLButtonElement | null;
    expect(fab).toBeNull();

    act(() => root.unmount());
  });

  it("TripsListView excludes soft-deleted trips while keeping ended trips visible read-only", () => {
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TripsListView, {
          trips: [
            {
              id: "t-deleted",
              owner_user_id: "u1",
              name: "Deleted Trip",
              start_date: "2026-04-01",
              end_date: "2026-04-05",
              base_currency: "THB",
              budget_amount: null,
              is_active: false,
              member_count: 1,
              txn_count: 0,
              spent_base: 0,
            },
            {
              id: "t-ended",
              owner_user_id: "u1",
              name: "Ended Trip",
              start_date: "2026-03-01",
              end_date: "2026-03-05",
              ended_at: "2026-03-05T00:00:00Z",
              is_ended: true,
              can_add_transactions: false,
              base_currency: "THB",
              budget_amount: null,
              is_active: true,
              member_count: 2,
              txn_count: 1,
              spent_base: 500,
            },
          ],
          loading: false,
          error: null,
          defaultBaseCurrency: "THB",
          theme: LIGHT_THEME,
          t,
          isDesktop: false,
          onSelectTrip: jest.fn(),
          onCreateTrip: jest.fn(async () => null),
        }),
      );
    });

    const text = container.textContent || "";
    expect(text).not.toContain("Deleted Trip");
    expect(text).toContain("Ended Trip");
    expect(text).toContain(t.tripEndedBadge);
    act(() => root.unmount());
  });

  it("PendingInvitesSheet hides pending invites for ended or soft-deleted trips", () => {
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(PendingInvitesSheet, {
          visible: true,
          invites: [
            {
              trip_id: "t-ended-invite",
              trip_name: "Ended Invite Trip",
              base_currency: "THB",
              start_date: "2026-02-01",
              end_date: "2026-02-05",
              is_ended: true,
              is_active: true,
              member: { ...peerMember, id: "m-ended", status: "pending" },
            },
            {
              trip_id: "t-active-invite",
              trip_name: "Live Invite Trip",
              base_currency: "THB",
              start_date: "2027-02-01",
              end_date: "2027-02-10",
              is_ended: false,
              is_active: true,
              member: { ...peerMember, id: "m-live", status: "pending" },
            },
          ],
          lang: "en",
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
          onAccept: jest.fn(async () => true),
          onDecline: jest.fn(async () => true),
        }),
      );
    });

    const text = container.textContent || "";
    expect(text).not.toContain("Ended Invite Trip");
    expect(text).toContain("Live Invite Trip");
    act(() => root.unmount());
  });

  it("TripDetailView shows disabled Leave trip + Transfer ownership first hint for owner with peers", () => {
    const detail = makeDetail();
    mockedUseTripDetail.mockReturnValue({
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

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TripDetailView, {
          tripId: "trip-1",
          currentUserId: "u1",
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

    const membersTab = Array.from(container.querySelectorAll("button")).find(
      (el) => el.textContent?.includes(t.membersTab),
    ) as HTMLButtonElement | undefined;
    expect(membersTab).toBeDefined();

    act(() => {
      membersTab?.click();
    });

    const text = container.textContent || "";
    expect(text).toContain(t.leaveTrip);
    expect(text).toContain(t.transferOwnershipFirst);

    const leaveBtn = Array.from(container.querySelectorAll("button")).find(
      (el) => el.textContent?.includes(t.leaveTrip),
    ) as HTMLButtonElement | undefined;
    expect(leaveBtn?.disabled).toBe(true);

    act(() => root.unmount());
  });

  it("TransactionFormModal shows non-blocking personal info note when date falls in ended trip", () => {
    const today = new Date().toISOString().slice(0, 10);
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
              name: "Food",
              type: "expense",
              color: "#FF6B6B",
              icon: "coffee",
            },
          ],
          baseCurrency: "THB",
          endedTrips: [
            {
              id: "trip-ended",
              owner_user_id: "u1",
              name: "Old Trip",
              start_date: "2020-01-01",
              end_date: today,
              base_currency: "THB",
              budget_amount: null,
              is_active: true,
              ended_at: `${today}T00:00:00Z`,
              is_ended: true,
              can_add_transactions: false,
              member_count: 2,
              txn_count: 1,
              spent_base: 100,
            },
          ],
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
          onSubmit: jest.fn(async () => true),
        }),
      );
    });

    const text = container.textContent || "";
    expect(text).toContain(t.personalDateInEndedTripNote);

    const saveBtn = Array.from(container.querySelectorAll("button")).find(
      (el) => el.textContent?.includes(t.save),
    ) as HTMLButtonElement | undefined;
    expect(saveBtn?.disabled).toBe(false);

    act(() => root.unmount());
  });
});
