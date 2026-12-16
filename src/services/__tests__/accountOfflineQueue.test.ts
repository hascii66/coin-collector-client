import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { SyncStatusBar } from "../../components/SyncStatusBar";
import { hasSyncedAccountCurrencyMismatch } from "../../hooks/useTransactionForm";
import {
  getCachedTransactionDetail,
  invalidateTransactionDetailCache,
  useTransactionDetail,
} from "../../hooks/useTransactionDetail";
import {
  createMemoryStore,
  createOfflineQueueEngine,
  detectEntityFromPath,
  detectQueueOp,
} from "../../utils/offlineQueueEngine";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";
import { accountService } from "../accountService";
import {
  clearOfflineData,
  initOfflineQueue,
  setApiNetworkOnline,
  subscribeOfflineQueue,
  syncOfflineQueue,
} from "../apiClient";
import { budgetService } from "../budgetService";
import { recurringService } from "../recurringService";
import { transactionService } from "../transactionService";

jest.mock("../supabase", () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn(async () => ({
        data: { session: { access_token: "test-token" } },
      })),
    },
  },
}));

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

describe("Phase 3c Accounts Offline Queue, Ordering & Cache Invalidation", () => {
  const originalFetch = global.fetch;

  beforeEach(async () => {
    jest.clearAllMocks();
    invalidateTransactionDetailCache();
    setApiNetworkOnline(true);
    await initOfflineQueue();
    await clearOfflineData();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("detects account and dependent offline queue op types cleanly", () => {
    expect(detectEntityFromPath("/api/v1/accounts")).toBe("accounts");
    expect(detectQueueOp("POST", "/api/v1/accounts", "accounts")).toBe(
      "create_account",
    );
    expect(detectQueueOp("PUT", "/api/v1/accounts/a1", "accounts")).toBe(
      "update_account",
    );
    expect(detectQueueOp("DELETE", "/api/v1/accounts/a1", "accounts")).toBe(
      "archive_account",
    );
    expect(
      detectQueueOp("POST", "/api/v1/accounts/a1/set-default", "accounts"),
    ).toBe("set_default_account");
    expect(detectQueueOp("POST", "/api/v1/transactions", "transactions")).toBe(
      "create_transaction",
    );
    expect(
      detectQueueOp("PUT", "/api/v1/transactions/t1", "transactions"),
    ).toBe("update_transaction");
    expect(detectQueueOp("POST", "/api/v1/budgets", "budgets")).toBe(
      "create_budget",
    );
    expect(detectQueueOp("PUT", "/api/v1/budgets/b1", "budgets")).toBe(
      "update_budget",
    );
    expect(detectQueueOp("POST", "/api/v1/recurring", "recurring")).toBe(
      "create_recurring",
    );
    expect(detectQueueOp("PUT", "/api/v1/recurring/r1", "recurring")).toBe(
      "update_recurring",
    );
  });

  it("enforces create_account before dependent set_default_account and reconciles across tx, budget, recurring ops", async () => {
    const store = createMemoryStore();
    const engine = createOfflineQueueEngine(store, { sleep: async () => {} });
    await engine.init();

    const invalidatedAccountCalls: number[] = [];
    const detailInvalidatedIds: string[][] = [];
    const unsubAcc = engine.subscribeAccountInvalidated(() =>
      invalidatedAccountCalls.push(1),
    );
    const unsubDetail = engine.subscribeTransactionDetailInvalidated((ids) =>
      detailInvalidatedIds.push(ids),
    );

    const tempAccId = engine.nextTempId(); // "-1"
    const tempTxId = engine.nextTempId(); // "-2"

    // Pre-populate read caches to verify optimistic updates + invalidation
    await engine.saveReadCache("/api/v1/accounts?include_archived=true", [
      {
        id: "acc-existing",
        name: "Main",
        kind: "cash",
        currency: "THB",
        is_default: true,
        is_archived: false,
      },
    ]);
    await engine.saveReadCache(`/api/v1/transactions/${tempTxId}`, {
      id: tempTxId,
      account_id: tempAccId,
      type: "expense",
      amount: 100,
    });

    // Enqueue set_default_account BEFORE create_account intentionally to test ordering
    await engine.enqueueWrite({
      op: "set_default_account",
      method: "POST",
      path: `/api/v1/accounts/${tempAccId}/set-default`,
      payload: undefined,
      entity: "accounts",
    });
    await engine.enqueueWrite({
      op: "create_account",
      method: "POST",
      path: "/api/v1/accounts",
      payload: { name: "KBank", kind: "bank", currency: "THB" },
      entity: "accounts",
      tempId: tempAccId,
      optimisticRecord: {
        id: tempAccId,
        name: "KBank",
        kind: "bank",
        currency: "THB",
        is_default: false,
        is_archived: false,
      },
    });
    await engine.enqueueWrite({
      op: "create_transaction",
      method: "POST",
      path: "/api/v1/transactions",
      payload: { account_id: tempAccId, amount: 100, type: "expense" },
      entity: "transactions",
      tempId: tempTxId,
      optimisticRecord: { id: tempTxId, account_id: tempAccId, amount: 100 },
    });
    await engine.enqueueWrite({
      op: "update_transaction",
      method: "PUT",
      path: `/api/v1/transactions/${tempTxId}`,
      payload: { account_id: tempAccId, amount: 120, type: "expense" },
      entity: "transactions",
    });
    await engine.enqueueWrite({
      op: "create_budget",
      method: "POST",
      path: "/api/v1/budgets",
      payload: { account_id: tempAccId, amount: 5000, period: "monthly" },
      entity: "budgets",
    });
    await engine.enqueueWrite({
      op: "update_budget",
      method: "PUT",
      path: "/api/v1/budgets/b1",
      payload: { account_id: tempAccId, amount: 6000, period: "monthly" },
      entity: "budgets",
    });
    await engine.enqueueWrite({
      op: "create_recurring",
      method: "POST",
      path: "/api/v1/recurring",
      payload: { account_id: tempAccId, amount: 400, frequency: "monthly" },
      entity: "recurring",
    });
    await engine.enqueueWrite({
      op: "update_recurring",
      method: "PUT",
      path: "/api/v1/recurring/r1",
      payload: { account_id: tempAccId, amount: 450, frequency: "monthly" },
      entity: "recurring",
    });

    // Verify ordering placed create_account before set_default_account
    expect(engine.getQueue()[0].op).toBe("create_account");
    expect(engine.getQueue()[1].op).toBe("set_default_account");

    const executed: { op: string; path: string; payload: unknown }[] = [];
    const res = await engine.syncQueue(async (item) => {
      executed.push({ op: item.op, path: item.path, payload: item.payload });
      if (item.op === "create_account") {
        return {
          status: 201,
          data: { id: "acc-uuid-real", name: "KBank", is_default: false },
        };
      }
      if (item.op === "create_transaction") {
        return {
          status: 201,
          data: { id: "tx-uuid-real", account_id: "acc-uuid-real" },
        };
      }
      return { status: 200, data: { id: "ok" } };
    });

    expect(res).toEqual({ synced: 8, dropped: 0, remaining: 0 });
    expect(executed[0].op).toBe("create_account");
    expect(executed[1]).toEqual({
      op: "set_default_account",
      path: "/api/v1/accounts/acc-uuid-real/set-default",
      payload: undefined,
    });
    expect(executed[2].payload).toEqual(
      expect.objectContaining({ account_id: "acc-uuid-real" }),
    );
    expect(executed[3].path).toBe("/api/v1/transactions/tx-uuid-real");
    expect(executed[3].payload).toEqual(
      expect.objectContaining({ account_id: "acc-uuid-real" }),
    );
    expect(executed[4].payload).toEqual(
      expect.objectContaining({ account_id: "acc-uuid-real" }),
    );
    expect(executed[5].payload).toEqual(
      expect.objectContaining({ account_id: "acc-uuid-real" }),
    );
    expect(executed[6].payload).toEqual(
      expect.objectContaining({ account_id: "acc-uuid-real" }),
    );
    expect(executed[7].payload).toEqual(
      expect.objectContaining({ account_id: "acc-uuid-real" }),
    );

    // Account cache invalidated on sync + transaction detail cache invalidated when temp account_id reconciled
    expect(invalidatedAccountCalls.length).toBeGreaterThan(0);
    expect(
      await engine.getReadCache("/api/v1/accounts?include_archived=true"),
    ).toBeNull();
    expect(detailInvalidatedIds.flat()).toContain(tempTxId);
    expect(
      await engine.getReadCache(`/api/v1/transactions/${tempTxId}`),
    ).toBeNull();

    unsubAcc();
    unsubDetail();
  });

  it("enqueues account ops offline, updates SyncStatusBar pending count, and syncs via apiClient", async () => {
    setApiNetworkOnline(true);
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/v1/accounts")) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify([
              {
                id: "acc-main",
                user_id: "u1",
                name: "Main",
                kind: "cash",
                currency: "THB",
                opening_balance: 0,
                balance: 0,
                is_default: true,
                is_archived: false,
                color: "#1B7A82",
              },
            ]),
        } as Response;
      }
      return { ok: true, status: 200, text: async () => "{}" } as Response;
    }) as typeof fetch;

    await accountService.list(true);

    let pendingCount = 0;
    const unsub = subscribeOfflineQueue((st) => {
      pendingCount = st.pendingCount;
    });

    setApiNetworkOnline(false);
    const created = await accountService.create({
      name: "Wallet",
      kind: "ewallet",
      currency: "THB",
      opening_balance: 200,
    });
    expect(created.id).toBe("-1");
    await accountService.update(created.id, {
      name: "Wallet Pro",
      kind: "ewallet",
      currency: "THB",
    });
    await accountService.setDefault(created.id);
    await accountService.archive("acc-main");

    // Also enqueue dependent budget + recurring + tx
    await transactionService.create({
      account_id: created.id,
      type: "expense",
      amount: 50,
      category: "Food",
      date: "2026-12-09",
    });
    await budgetService.create({
      account_id: created.id,
      amount: 3000,
      period: "monthly",
      category_id: "c1",
    });
    await recurringService.create({
      account_id: created.id,
      type: "expense",
      amount: 100,
      category_id: "c1",
      note: "Net",
      frequency: "monthly",
      interval_count: 1,
      start_date: "2026-12-01",
    });

    expect(pendingCount).toBe(7);

    // SyncStatusBar renders pending count including account ops
    const container = document.createElement("div");
    const root = createRoot(container);
    act(() => {
      root.render(
        React.createElement(SyncStatusBar, {
          vm: {
            isOnline: false,
            pendingCount,
            failedCount: 0,
            syncing: false,
            lastSyncedAt: null,
            toastMessage: null,
            retrySync: jest.fn(async () => {}),
            dismissToast: jest.fn(),
          },
          theme: LIGHT_THEME,
          t: getTranslations("en"),
        }),
      );
    });
    expect(container.textContent).toContain("7 pending");
    act(() => root.unmount());

    // Blocked currency mismatch on already-synced transaction offline edit
    global.fetch = jest.fn(async () => {
      throw new Error("should not hit fetch");
    }) as typeof fetch;
    await expect(
      transactionService.update("tx-synced-1", {
        account_id: "acc-nonexistent-usd",
        type: "expense",
        amount: 20,
        category: "Food",
        date: "2026-12-09",
      }),
    ).resolves.toBeDefined();

    // Inject mismatched currency account into cache to confirm block
    await expect(
      (async () => {
        setApiNetworkOnline(true);
        global.fetch = jest.fn(async () => ({
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify([
              { id: "acc-thb", currency: "THB", is_default: true },
              { id: "acc-usd", currency: "USD", is_default: false },
            ]),
        })) as typeof fetch;
        await accountService.list(true);
        setApiNetworkOnline(false);
        await transactionService.update("tx-synced-1", {
          account_id: "acc-usd",
          type: "expense",
          amount: 20,
          category: "Food",
          date: "2026-12-09",
        });
      })(),
    ).rejects.toThrow(/currency/i);

    unsub();

    // Online sync reconciles created "-1" and drains queue
    setApiNetworkOnline(true);
    const seenUrls: string[] = [];
    global.fetch = jest.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        seenUrls.push(`${init?.method ?? "GET"} ${url}`);
        if (init?.method === "DELETE") {
          return { ok: true, status: 204, text: async () => "" } as Response;
        }
        if (init?.method === "POST" && url.endsWith("/api/v1/accounts")) {
          return {
            ok: true,
            status: 201,
            text: async () =>
              JSON.stringify({ id: "acc-server-99", name: "Wallet" }),
          } as Response;
        }
        if (init?.method === "POST" && url.endsWith("/api/v1/transactions")) {
          return {
            ok: true,
            status: 201,
            text: async () =>
              JSON.stringify({
                id: "tx-server-1",
                account_id: "acc-server-99",
              }),
          } as Response;
        }
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ id: "ok-id" }),
        } as Response;
      },
    ) as typeof fetch;

    const synced = await syncOfflineQueue(true);
    expect(synced.remaining).toBe(0);
    expect(
      seenUrls.some((u) =>
        u.includes("/api/v1/accounts/acc-server-99/set-default"),
      ),
    ).toBe(true);
  });

  it("defensively blocks currency mismatch in useTransactionForm helper & invalidates useTransactionDetail", async () => {
    expect(
      hasSyncedAccountCurrencyMismatch(
        [
          {
            id: "acc-1",
            user_id: "u1",
            name: "Main",
            kind: "cash",
            currency: "THB",
            opening_balance: 0,
            balance: 0,
            is_default: true,
            is_archived: false,
            color: "#1B7A82",
          },
          {
            id: "acc-usd",
            user_id: "u1",
            name: "USD",
            kind: "bank",
            currency: "USD",
            opening_balance: 0,
            balance: 0,
            is_default: false,
            is_archived: false,
            color: "#157347",
          },
        ],
        "acc-usd",
        { id: "tx-synced", account_id: "acc-1" },
        "THB",
      ),
    ).toBe(true);

    // Offline temp tx edit does not trigger already-synced block
    expect(
      hasSyncedAccountCurrencyMismatch(
        [],
        "acc-usd",
        { id: "-1", account_id: "acc-1" },
        "THB",
      ),
    ).toBe(false);

    // useTransactionDetail invalidates + refetches when txId's account_id reconciles
    const getSpy = jest
      .spyOn(transactionService, "getById")
      .mockResolvedValueOnce({
        id: "tx-9",
        user_id: "u1",
        account_id: "acc-old",
        type: "expense",
        amount: 50,
        category: "Food",
        date: "2026-12-09",
        note: "initial",
      })
      .mockResolvedValueOnce({
        id: "tx-9",
        user_id: "u1",
        account_id: "acc-new",
        type: "expense",
        amount: 50,
        category: "Food",
        date: "2026-12-09",
        note: "reconciled",
      });

    let detail!: ReturnType<typeof useTransactionDetail>;
    function Harness() {
      detail = useTransactionDetail("tx-9");
      return null;
    }
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => {
      root.render(React.createElement(Harness));
      await Promise.resolve();
    });
    expect(detail.transaction?.account_id).toBe("acc-old");
    expect(getCachedTransactionDetail("tx-9")?.account_id).toBe("acc-old");

    act(() => {
      invalidateTransactionDetailCache(["tx-9"]);
    });
    await act(async () => {
      await detail.refresh();
    });
    expect(detail.transaction?.account_id).toBe("acc-new");
    expect(getSpy).toHaveBeenCalledTimes(2);
    act(() => root.unmount());
  });

  it("blocks offline transaction enqueue with toast when currency mismatches cached account currency", async () => {
    global.fetch = jest.fn(async (input) => {
      const url = String(input);
      if (url.includes("/api/v1/accounts")) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify([
              {
                id: "acc-jpy",
                user_id: "u1",
                name: "JPY Wallet",
                kind: "bank",
                currency: "JPY",
                opening_balance: 0,
                balance: 0,
                is_default: false,
                is_archived: false,
                color: "#157347",
              },
            ]),
        } as unknown as Response;
      }
      return {
        ok: false,
        status: 404,
        text: async () => "{}",
      } as unknown as Response;
    }) as typeof fetch;

    // Prime accounts read cache while online via apiClient
    await accountService.list();

    let toastMsg: string | null = null;
    const unsub = subscribeOfflineQueue((snap) => {
      if (snap.toastMessage) toastMsg = snap.toastMessage;
    });

    setApiNetworkOnline(false);
    await expect(
      transactionService.create({
        account_id: "acc-jpy",
        type: "expense",
        amount: 100,
        currency: "THB",
        original_amount: 100,
        exchange_rate: 1,
        category: "Food",
        date: "2026-12-16",
        note: "mismatch test",
      }),
    ).rejects.toThrow("currency must match account currency");

    expect(toastMsg).toBe("currency must match account currency");
    unsub();
  });
});
