import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTrips } from "../useTrips";
import { useTripDetail } from "../useTripDetail";
import { buildFxCacheKey, useDisplayCurrency } from "../useDisplayCurrency";
import { useTripTransactionForm } from "../useTripTransactionForm";
import { tripService } from "../../services/tripService";
import * as fxService from "../../services/fxService";

jest.mock("../../services/tripService", () => ({
  tripService: {
    listTrips: jest.fn(),
    listPendingInvites: jest.fn(),
    createTrip: jest.fn(),
    getTrip: jest.fn(),
    updateTrip: jest.fn(),
    deleteTrip: jest.fn(),
    inviteMember: jest.fn(),
    acceptInvite: jest.fn(),
    declineInvite: jest.fn(),
    removeMember: jest.fn(),
    listTripTransactions: jest.fn(),
    createTripTransaction: jest.fn(),
    updateTripTransaction: jest.fn(),
    deleteTripTransaction: jest.fn(),
    getFxRate: jest.fn(),
  },
}));

const mockedTripSvc = tripService as jest.Mocked<typeof tripService>;

function mountHook<T>(useHook: () => T): {
  current: () => T;
  unmount: () => void;
} {
  let latest: T;
  const container = document.createElement("div");
  document.body.appendChild(container);
  let root: Root;

  function Harness() {
    latest = useHook();
    return null;
  }

  act(() => {
    root = createRoot(container);
    root.render(React.createElement(Harness));
  });

  return {
    current: () => latest,
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe("Trip ViewModels", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  it("useTrips loads trips, creates a trip, and extracts pending invites", async () => {
    mockedTripSvc.listTrips.mockResolvedValue([
      {
        id: "trip-1",
        owner_user_id: "u1",
        name: "Tokyo 2026",
        start_date: "2026-04-01",
        end_date: "2026-04-07",
        base_currency: "THB",
        budget_amount: 50000,
        is_active: true,
        member_count: 2,
        txn_count: 3,
        spent_base: 12000,
      },
    ]);
    mockedTripSvc.listPendingInvites.mockResolvedValue([
      {
        trip_id: "trip-1",
        trip_name: "Tokyo 2026",
        base_currency: "THB",
        start_date: "2026-04-01",
        member: {
          id: "m2",
          trip_id: "trip-1",
          user_id: "u2",
          role: "member",
          status: "pending",
          invited_by_user_id: "u1",
          invited_email: "u2@example.com",
          joined_at: null,
        },
      },
    ]);
    mockedTripSvc.createTrip.mockResolvedValue({
      id: "trip-2",
      owner_user_id: "u1",
      name: "Osaka",
      start_date: "2026-05-01",
      end_date: null,
      base_currency: "JPY",
      budget_amount: null,
      is_active: true,
    });

    const hook = mountHook(() => useTrips(true, "u2", "u2@example.com"));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(hook.current().trips).toHaveLength(1);
    expect(hook.current().pendingInvites).toHaveLength(1);
    expect(hook.current().pendingInvites[0].trip_name).toBe("Tokyo 2026");

    let createdId: string | undefined;
    await act(async () => {
      const created = await hook.current().createTrip({
        name: "Osaka",
        start_date: "2026-05-01",
        base_currency: "JPY",
      });
      createdId = created?.id;
    });
    expect(createdId).toBe("trip-2");
    hook.unmount();
  });

  it("useTripDetail fetches detail + members + totals and updates trip", async () => {
    mockedTripSvc.getTrip.mockResolvedValue({
      id: "trip-1",
      owner_user_id: "u1",
      name: "Tokyo 2026",
      start_date: "2026-04-01",
      end_date: "2026-04-07",
      base_currency: "THB",
      budget_amount: 40000,
      is_active: true,
      member_count: 1,
      totals: {
        spent_base: 5000,
        income_base: 0,
        net_base: -5000,
        txn_count: 1,
      },
      members: [],
    });
    mockedTripSvc.updateTrip.mockResolvedValue({
      id: "trip-1",
      owner_user_id: "u1",
      name: "Tokyo Updated",
      start_date: "2026-04-01",
      end_date: "2026-04-08",
      base_currency: "THB",
      budget_amount: 45000,
      is_active: true,
    });

    const hook = mountHook(() => useTripDetail("trip-1", true));
    await act(async () => {
      await Promise.resolve();
    });

    expect(hook.current().totals.spent_base).toBe(5000);

    let ok = false;
    await act(async () => {
      ok = await hook.current().updateTrip({
        name: "Tokyo Updated",
        start_date: "2026-04-01",
        end_date: "2026-04-08",
        base_currency: "THB",
        budget_amount: 45000,
      });
    });
    expect(ok).toBe(true);
    expect(mockedTripSvc.updateTrip).toHaveBeenCalledWith(
      "trip-1",
      expect.objectContaining({ name: "Tokyo Updated" }),
    );
    hook.unmount();
  });

  it("useDisplayCurrency caches FX by (from,to,day) and falls back to fxService", async () => {
    mockedTripSvc.getFxRate.mockRejectedValueOnce(new Error("offline"));
    const fallbackSpy = jest
      .spyOn(fxService, "fetchExchangeRate")
      .mockResolvedValueOnce({
        rate: 0.25,
        date: "2026-12-04",
        source: "fallback",
      });

    const hook = mountHook(() => useDisplayCurrency("trip-1", "THB", "USD"));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(hook.current().rate).toBe(0.25);
    expect(hook.current().convertBase(100)).toBe(25);
    expect(fallbackSpy).toHaveBeenCalledWith("THB", "USD");

    const today = new Date().toISOString().slice(0, 10);
    const cached = await AsyncStorage.getItem(
      `cc_trip_fx_v1:${buildFxCacheKey("THB", "USD", today)}`,
    );
    expect(cached).toBe("0.25");
    hook.unmount();
  });

  it("useTripTransactionForm defaults paid_by to recorder and validates input", () => {
    const members = [
      {
        id: "m1",
        trip_id: "trip-1",
        user_id: "u1",
        role: "owner" as const,
        status: "accepted" as const,
        invited_by_user_id: null,
        invited_email: "u1@test.com",
        joined_at: "2026-04-01T00:00:00Z",
      },
      {
        id: "m2",
        trip_id: "trip-1",
        user_id: "u2",
        role: "member" as const,
        status: "accepted" as const,
        invited_by_user_id: "u1",
        invited_email: "u2@test.com",
        joined_at: "2026-04-01T00:00:00Z",
      },
    ];
    const cats = [
      {
        id: "c1",
        name: "Food",
        type: "expense" as const,
        icon: "utensils",
        color: "#FF0000",
      },
      {
        id: "c2",
        name: "Refund",
        type: "income" as const,
        icon: "dollar-sign",
        color: "#00FF00",
      },
    ];

    const hook = mountHook(() =>
      useTripTransactionForm("THB", "u1", members, cats, null),
    );
    expect(hook.current().paidByUserId).toBe("u1");
    expect(hook.current().filteredCategories).toHaveLength(1);

    let payload: ReturnType<
      ReturnType<typeof hook.current>["validateAndBuild"]
    > = null;
    act(() => {
      payload = hook.current().validateAndBuild();
    });
    expect(payload).toBeNull();
    expect(hook.current().error).toBeTruthy();

    act(() => {
      hook.current().setOriginalAmount("1000");
      hook.current().setCurrency("JPY");
      hook.current().setExchangeRate("0.23");
      hook.current().setPaidByUserId("u2");
      hook.current().setCategoryId("c1");
      hook.current().setNote("Ramen");
    });

    act(() => {
      payload = hook.current().validateAndBuild();
    });
    expect(payload).toEqual(
      expect.objectContaining({
        paid_by_user_id: "u2",
        currency: "JPY",
        original_amount: 1000,
        exchange_rate: 0.23,
        base_amount: 230,
        category_id: "c1",
        note: "Ramen",
      }),
    );
    hook.unmount();
  });

  it("useTrips excludes soft-deleted trips and ended-trip pending invites", async () => {
    mockedTripSvc.listTrips.mockResolvedValueOnce([
      {
        id: "t-del",
        owner_user_id: "u1",
        name: "Soft Deleted",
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
        id: "t-end",
        owner_user_id: "u1",
        name: "Ended ReadOnly",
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
        spent_base: 100,
      },
    ]);
    mockedTripSvc.listPendingInvites.mockResolvedValueOnce([
      {
        trip_id: "t-inv-ended",
        trip_name: "Ended Invite",
        base_currency: "THB",
        start_date: "2026-02-01",
        end_date: "2026-02-05",
        is_ended: true,
        is_active: true,
        member: {
          id: "m1",
          trip_id: "t-inv-ended",
          user_id: "u1",
          role: "member",
          status: "pending",
          invited_by_user_id: "u2",
          invited_email: "u1@test.com",
          joined_at: null,
        },
      },
      {
        trip_id: "t-inv-live",
        trip_name: "Open Invite",
        base_currency: "THB",
        start_date: "2027-02-01",
        end_date: "2027-02-10",
        is_ended: false,
        is_active: true,
        member: {
          id: "m2",
          trip_id: "t-inv-live",
          user_id: "u1",
          role: "member",
          status: "pending",
          invited_by_user_id: "u2",
          invited_email: "u1@test.com",
          joined_at: null,
        },
      },
    ]);

    const hook = mountHook(() => useTrips(true, "u1", "u1@test.com"));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(hook.current().trips.map((tr) => tr.id)).toEqual(["t-end"]);
    expect(hook.current().trips[0]?.is_ended).toBe(true);
    expect(hook.current().pendingInvites.map((i) => i.trip_id)).toEqual([
      "t-inv-live",
    ]);
    hook.unmount();
  });
});
