import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useTripBudgets } from "../useTripBudgets";
import { useSettleUp } from "../useSettleUp";
import { tripService } from "../../services/tripService";
import { invalidateOfflineCache } from "../../services/apiClient";
import {
  createMemoryStore,
  createOfflineQueueEngine,
  detectEntityFromPath,
  detectQueueOp,
} from "../../utils/offlineQueueEngine";
import type { SettleUpResponse, TripBudget } from "../../types/trip";

jest.mock("../../services/tripService", () => ({
  tripService: {
    listTripBudgets: jest.fn(),
    createTripBudget: jest.fn(),
    updateTripBudget: jest.fn(),
    deleteTripBudget: jest.fn(),
    getSettleUp: jest.fn(),
  },
}));

jest.mock("../../services/apiClient", () => ({
  invalidateOfflineCache: jest.fn(async () => {}),
}));

const mockedSvc = tripService as jest.Mocked<typeof tripService>;
const mockedInvalidate = invalidateOfflineCache as jest.MockedFunction<
  typeof invalidateOfflineCache
>;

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

describe("Phase B Trip Budgets & Settle-up ViewModels + Offline Ops", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("useTripBudgets supports owner CRUD, computes rollups, and guards non-owner/ended", async () => {
    const sample: TripBudget[] = [
      {
        id: "tb-1",
        trip_id: "trip-1",
        category_id: null,
        name: "Overall",
        color: "",
        budget: 5000,
        spent_base: 1200,
        remaining: 3800,
        percentage: 24,
      },
      {
        id: "tb-2",
        trip_id: "trip-1",
        category_id: "cat-1",
        name: "Food",
        color: "#FF6B6B",
        budget: 1500,
        spent_base: 1200,
        remaining: 300,
        percentage: 80,
      },
    ];
    mockedSvc.listTripBudgets.mockResolvedValue(sample);
    mockedSvc.createTripBudget.mockResolvedValue(sample[1]);
    mockedSvc.updateTripBudget.mockResolvedValue(sample[1]);
    mockedSvc.deleteTripBudget.mockResolvedValue(undefined);

    const onMutated = jest.fn();
    const ownerH = mountHook(() =>
      useTripBudgets("trip-1", true, false, true, onMutated),
    );
    await act(async () => {});

    expect(ownerH.current().items).toHaveLength(2);
    expect(ownerH.current().overall?.id).toBe("tb-1");
    expect(ownerH.current().categoryBudgets).toHaveLength(1);
    expect(ownerH.current().totalBudgeted).toBe(5000);
    expect(ownerH.current().totalSpent).toBe(1200);

    await act(async () => {
      expect(
        await ownerH
          .current()
          .createBudget({ category_id: "cat-1", amount: 1500 }),
      ).toBe(true);
      expect(
        await ownerH
          .current()
          .updateBudget("tb-2", { category_id: "cat-1", amount: 1800 }),
      ).toBe(true);
      expect(await ownerH.current().deleteBudget("tb-2")).toBe(true);
    });
    expect(onMutated).toHaveBeenCalledTimes(3);
    ownerH.unmount();

    // Non-owner blocked
    const memberH = mountHook(() =>
      useTripBudgets("trip-1", false, false, true),
    );
    await act(async () => {});
    await act(async () => {
      expect(
        await memberH.current().createBudget({ category_id: null, amount: 500 }),
      ).toBe(false);
    });
    expect(memberH.current().error).toContain("owner");
    expect(mockedSvc.createTripBudget).toHaveBeenCalledTimes(1);
    memberH.unmount();

    // Ended trip blocked
    const endedH = mountHook(() => useTripBudgets("trip-1", true, true, true));
    await act(async () => {});
    await act(async () => {
      expect(
        await endedH.current().updateBudget("tb-1", { category_id: null, amount: 500 }),
      ).toBe(false);
    });
    expect(endedH.current().error).toContain("ended");
    expect(mockedSvc.updateTripBudget).toHaveBeenCalledTimes(1);
    endedH.unmount();
  });

  it("useSettleUp fetches balances & transfers, supports empty state & invalidation", async () => {
    const emptyRes: SettleUpResponse = {
      trip_id: "trip-1",
      base_currency: "THB",
      total_spent: 0,
      balances: [
        { user_id: "u1", display_name: "Alice", paid_by_total: 0, share: 0, balance: 0 },
      ],
      transfers: [],
    };
    mockedSvc.getSettleUp.mockResolvedValue(emptyRes);

    const h = mountHook(() => useSettleUp("trip-1", true));
    await act(async () => {});

    expect(h.current().data?.transfers).toEqual([]);
    expect(h.current().data?.total_spent).toBe(0);

    await act(async () => {
      await h.current().invalidateAndRefresh();
    });
    expect(mockedInvalidate).toHaveBeenCalledWith(
      "/api/v1/trips/trip-1/settle-up",
    );
    h.unmount();
  });

  it("offline queue detects and caches trip budget CRUD ops", async () => {
    expect(
      detectQueueOp("POST", "/api/v1/trips/trip-1/budgets", detectEntityFromPath("/api/v1/trips/trip-1/budgets")),
    ).toBe("create_trip_budget");
    expect(
      detectQueueOp("PUT", "/api/v1/trips/trip-1/budgets/tb-1", "trips"),
    ).toBe("update_trip_budget");
    expect(
      detectQueueOp("DELETE", "/api/v1/trips/trip-1/budgets/tb-1", "trips"),
    ).toBe("delete_trip_budget");

    const engine = createOfflineQueueEngine(createMemoryStore());
    await engine.init();
    await engine.saveReadCache("/api/v1/trips/trip-1/budgets", []);

    const tempId = engine.nextTempId();
    await engine.enqueueWrite({
      op: "create_trip_budget",
      method: "POST",
      path: "/api/v1/trips/trip-1/budgets",
      payload: { category_id: null, amount: 2500 },
      entity: "trips",
      tempId,
      optimisticRecord: {
        id: tempId,
        trip_id: "trip-1",
        category_id: null,
        name: "Overall",
        budget: 2500,
        spent_base: 0,
        remaining: 2500,
        percentage: 0,
      },
    });

    const cached = await engine.getReadCache<TripBudget[]>(
      "/api/v1/trips/trip-1/budgets",
    );
    expect(cached).toHaveLength(1);
    expect(cached?.[0].budget).toBe(2500);

    await engine.enqueueWrite({
      op: "update_trip_budget",
      method: "PUT",
      path: `/api/v1/trips/trip-1/budgets/${tempId}`,
      payload: { category_id: null, amount: 3000 },
      entity: "trips",
      optimisticRecord: { id: tempId, budget: 3000 },
    });
    const afterUpdate = await engine.getReadCache<TripBudget[]>(
      "/api/v1/trips/trip-1/budgets",
    );
    expect(afterUpdate?.[0].budget).toBe(3000);

    await engine.enqueueWrite({
      op: "delete_trip_budget",
      method: "DELETE",
      path: `/api/v1/trips/trip-1/budgets/${tempId}`,
      payload: undefined,
      entity: "trips",
    });
    const afterDelete = await engine.getReadCache<TripBudget[]>(
      "/api/v1/trips/trip-1/budgets",
    );
    expect(afterDelete).toHaveLength(0);
  });
});
