import React, { act } from "react";
import { createRoot } from "react-dom/client";
import {
  createMemoryStore,
  createOfflineQueueEngine,
  MAX_OFFLINE_RETRIES,
  OFFLINE_QUEUE_KEY,
} from "../../utils/offlineQueueEngine";
import { NetworkProvider } from "../useNetworkStatus";
import { useOfflineQueue } from "../useOfflineQueue";
import * as apiClient from "../../services/apiClient";
import { flushMicrotasks, renderHook } from "../../test/renderHook";

jest.mock("../../services/supabase", () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn(async () => ({
        data: { session: { access_token: "tok-test" } },
      })),
    },
  },
}));

describe("useOfflineQueue & offlineQueueEngine", () => {
  it("persists queue across restart and reconciles temp negative IDs across cache and dependent ops", async () => {
    const store = createMemoryStore();
    const eng1 = createOfflineQueueEngine(store, {
      sleep: async () => {},
      baseBackoffMs: 1,
    });
    await eng1.init();
    await eng1.saveReadCache("/api/v1/transactions?month=2026-05&first_day=1", {
      start_date: "2026-05-01",
      end_date: "2026-05-31",
      items: [],
      totals: { income: 0, expense: 0, balance: 0 },
    });

    const tempId = eng1.nextTempId();
    expect(tempId).toBe("-1");

    await eng1.enqueueWrite({
      op: "POST transactions",
      method: "POST",
      path: "/api/v1/transactions",
      payload: {
        type: "expense",
        amount: 45,
        date: "2026-05-10",
        category: "Food",
        note: "Pho",
      },
      tempId,
      optimisticRecord: {
        id: tempId,
        type: "expense",
        amount: 45,
        base_amount: 45,
        date: "2026-05-10",
      },
    });
    await eng1.enqueueWrite({
      op: "PUT transactions",
      method: "PUT",
      path: `/api/v1/transactions/${tempId}`,
      payload: {
        type: "expense",
        amount: 50,
        date: "2026-05-10",
        category: "Food",
        note: "Pho XL",
      },
      optimisticRecord: {
        id: tempId,
        type: "expense",
        amount: 50,
        base_amount: 50,
        date: "2026-05-10",
      },
    });

    // Simulate app restart with fresh engine instance over same backing store.
    const eng2 = createOfflineQueueEngine(store, {
      sleep: async () => {},
      baseBackoffMs: 1,
    });
    await eng2.init();
    expect(eng2.getQueue()).toHaveLength(2);
    expect(await store.getItem(OFFLINE_QUEUE_KEY)).toContain(tempId);

    const executedPaths: string[] = [];
    const res = await eng2.syncQueue(async (item) => {
      executedPaths.push(item.path);
      if (item.method === "POST") {
        return { status: 201, data: { id: "tx-real-uuid" } };
      }
      return { status: 200, data: { id: "tx-real-uuid" } };
    });

    expect(res).toEqual({ synced: 2, dropped: 0, remaining: 0 });
    expect(executedPaths).toEqual([
      "/api/v1/transactions",
      "/api/v1/transactions/tx-real-uuid",
    ]);
    const cached = await eng2.getReadCache<{ items: { id: string }[] }>(
      "/api/v1/transactions?month=2026-05&first_day=1",
    );
    expect(cached?.items[0].id).toBe("tx-real-uuid");
  });

  it("drops permanent 4xx errors with toast and retries 5xx with exponential backoff capped at 3", async () => {
    const store = createMemoryStore();
    const sleeps: number[] = [];
    const eng = createOfflineQueueEngine(store, {
      sleep: async (ms) => {
        sleeps.push(ms);
      },
      baseBackoffMs: 100,
    });
    await eng.init();

    await eng.enqueueWrite({
      op: "POST categories",
      method: "POST",
      path: "/api/v1/categories",
      payload: { name: "Dup" },
    });
    await eng.enqueueWrite({
      op: "POST transactions",
      method: "POST",
      path: "/api/v1/transactions",
      payload: { amount: 10 },
    });

    let calls5xx = 0;
    const res = await eng.syncQueue(async (item) => {
      if (item.path === "/api/v1/categories") {
        return { status: 400, error: "duplicate category" };
      }
      calls5xx += 1;
      return { status: 503, error: "upstream unavailable" };
    });

    expect(res).toEqual({ synced: 0, dropped: 1, remaining: 1 });
    expect(calls5xx).toBe(MAX_OFFLINE_RETRIES);
    expect(sleeps).toEqual([100, 200]);
    expect(eng.getState().failedCount).toBe(1);
    expect(eng.getState().toastMessage).toContain("duplicate category");
  });

  it("useOfflineQueue drains on reconnect, triggers onSynced, and supports manual retrySync", async () => {
    const syncSpy = jest
      .spyOn(apiClient, "syncOfflineQueue")
      .mockResolvedValue({ synced: 2, dropped: 0, remaining: 0 });
    const dismissSpy = jest
      .spyOn(apiClient, "dismissOfflineToast")
      .mockImplementation(() => {});
    const onSynced = jest.fn();

    const { result, unmount } = renderHook(() => {
      return useOfflineQueue(true, onSynced);
    });

    // Wrap via NetworkProvider to test reconnect event flow directly.
    unmount();

    let latestVM: ReturnType<typeof useOfflineQueue> | null = null;
    function Consumer() {
      latestVM = useOfflineQueue(true, onSynced);
      return null;
    }

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(
          NetworkProvider,
          null,
          React.createElement(Consumer),
        ),
      );
    });
    await flushMicrotasks();

    // Go offline then back online -> triggers reconnect callback
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    await flushMicrotasks();
    expect(latestVM!.isOnline).toBe(false);

    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await flushMicrotasks();
    expect(latestVM!.isOnline).toBe(true);
    expect(onSynced).toHaveBeenCalled();

    await act(async () => {
      await latestVM!.retrySync();
    });
    expect(syncSpy).toHaveBeenCalledWith(true);

    act(() => {
      latestVM!.dismissToast();
    });
    expect(dismissSpy).toHaveBeenCalled();

    act(() => {
      root.unmount();
    });
    container.remove();
    syncSpy.mockRestore();
    dismissSpy.mockRestore();
    expect(result).toBeDefined();
  });
});
