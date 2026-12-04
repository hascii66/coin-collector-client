import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTrips } from "../useTrips";
import { useTripMembers } from "../useTripMembers";
import { buildFxCacheKey, useDisplayCurrency } from "../useDisplayCurrency";
import { tripService } from "../../services/tripService";
import * as fxService from "../../services/fxService";
import {
  createMemoryStore,
  createOfflineQueueEngine,
} from "../../utils/offlineQueueEngine";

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

describe("Phase 4 Trip Hook Coverage Gaps", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  it("useTrips handles createTrip errors cleanly and exposes error message", async () => {
    mockedTripSvc.listTrips.mockResolvedValue([]);
    mockedTripSvc.listPendingInvites.mockResolvedValue([]);
    mockedTripSvc.createTrip.mockRejectedValue(
      new Error("Trip name is required"),
    );

    const hook = mountHook(() => useTrips(true, "u1", "u1@example.com"));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    let res: unknown = "unset";
    await act(async () => {
      res = await hook.current().createTrip({
        name: "",
        start_date: "2026-12-01",
        base_currency: "THB",
      });
    });

    expect(res).toBeNull();
    expect(hook.current().error).toBe("Trip name is required");
    hook.unmount();
  });

  it("useTripMembers handles invite, accept, decline, remove and error flows", async () => {
    const onChanged = jest.fn();
    mockedTripSvc.inviteMember.mockResolvedValueOnce({
      created: true,
      member: {
        id: "m2",
        trip_id: "trip-1",
        user_id: null,
        role: "member",
        status: "pending",
        invited_by_user_id: "u1",
        invited_email: "bob@example.com",
        joined_at: null,
      },
    });
    mockedTripSvc.acceptInvite.mockResolvedValueOnce({
      id: "m2",
      trip_id: "trip-1",
      user_id: "u2",
      role: "member",
      status: "accepted",
      invited_by_user_id: "u1",
      invited_email: "bob@example.com",
      joined_at: "2026-12-04T00:00:00Z",
    });
    mockedTripSvc.declineInvite.mockResolvedValueOnce({
      id: "m3",
      trip_id: "trip-1",
      user_id: "u3",
      role: "member",
      status: "declined",
      invited_by_user_id: "u1",
      invited_email: "c@example.com",
      joined_at: null,
    });
    mockedTripSvc.removeMember.mockResolvedValueOnce(undefined);

    const hook = mountHook(() => useTripMembers("trip-1", onChanged));

    await act(async () => {
      const inv = await hook.current().invite("bob@example.com");
      expect(inv?.created).toBe(true);
    });
    await act(async () => {
      expect(await hook.current().accept("m2")).toBe(true);
    });
    await act(async () => {
      expect(await hook.current().decline("m3")).toBe(true);
    });
    await act(async () => {
      expect(await hook.current().remove("m2")).toBe(true);
    });

    expect(onChanged).toHaveBeenCalledTimes(4);

    // Error branch on remove (e.g. owner attempting to leave -> 409)
    mockedTripSvc.removeMember.mockRejectedValueOnce(
      new Error("owner cannot leave trip"),
    );
    await act(async () => {
      expect(await hook.current().remove("m1")).toBe(false);
    });
    expect(hook.current().error).toBe("owner cannot leave trip");
    hook.unmount();
  });

  it("useDisplayCurrency serves cached FX rate without network call, and falls back on miss", async () => {
    const today = new Date().toISOString().slice(0, 10);
    await AsyncStorage.setItem(
      `cc_trip_fx_v1:${buildFxCacheKey("THB", "JPY", today)}`,
      "4.35",
    );

    const hook = mountHook(() => useDisplayCurrency("trip-1", "THB", "JPY"));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    // Cache hit: neither tripService.getFxRate nor fxService.fetchExchangeRate is called.
    expect(hook.current().rate).toBe(4.35);
    expect(hook.current().convertBase(100)).toBe(435);
    expect(mockedTripSvc.getFxRate).not.toHaveBeenCalled();

    // Switch to EUR -> cache miss -> tripService fails -> falls back to fxService.
    mockedTripSvc.getFxRate.mockRejectedValueOnce(new Error("proxy down"));
    const fxSpy = jest
      .spyOn(fxService, "fetchExchangeRate")
      .mockResolvedValueOnce({ rate: 0.026, date: today, source: "fallback" });

    act(() => {
      hook.current().setDisplayCurrency("EUR");
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(fxSpy).toHaveBeenCalledWith("THB", "EUR");
    expect(hook.current().rate).toBe(0.026);
    expect(hook.current().convertBase(100)).toBe(2.6);
    hook.unmount();
  });

  it("realtime event arriving while offline op is queued uses last-write-wins unless server returns 409", async () => {
    const store = createMemoryStore();
    const engine = createOfflineQueueEngine(store, { sleep: async () => {} });
    await engine.init();

    // Queue an offline update for txn-1
    await engine.enqueueWrite({
      op: "update_trip_transaction",
      method: "PUT",
      path: "/api/v1/trips/trip-1/transactions/txn-1",
      payload: {
        type: "expense",
        currency: "THB",
        original_amount: 400,
        exchange_rate: 1,
      },
      entity: "trips",
    });

    // Simulate a realtime event invalidating read cache while op is still queued
    await engine.invalidateReadCache("/api/v1/trips/trip-1/transactions");
    expect(engine.getState().toastMessage).toBeNull();
    expect(engine.getState().pendingCount).toBe(1);

    // Sync succeeds (200) -> last-write-wins, no conflict toast
    const okRes = await engine.syncQueue(async () => ({
      status: 200,
      data: { id: "txn-1", base_amount: 400 },
    }));
    expect(okRes).toEqual({ synced: 1, dropped: 0, remaining: 0 });
    expect(engine.getState().toastMessage).toBeNull();

    // If server returns 409 Conflict -> drop with toast
    await engine.enqueueWrite({
      op: "update_trip_transaction",
      method: "PUT",
      path: "/api/v1/trips/trip-1/transactions/txn-1",
      payload: {
        type: "expense",
        currency: "THB",
        original_amount: 450,
        exchange_rate: 1,
      },
      entity: "trips",
    });
    const conflictRes = await engine.syncQueue(async () => ({
      status: 409,
      error: "conflict",
    }));
    expect(conflictRes).toEqual({ synced: 0, dropped: 1, remaining: 0 });
    expect(engine.getState().toastMessage).toContain("update_trip_transaction");
  });
});
