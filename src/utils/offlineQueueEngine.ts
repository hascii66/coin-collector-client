export interface KeyValueStore {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

export const OFFLINE_QUEUE_KEY = "cc_offline_queue";
export const OFFLINE_CACHE_KEY = "cc_offline_cache";
export const MAX_OFFLINE_RETRIES = 3;

export type QueueEntity =
  | "transactions"
  | "categories"
  | "budgets"
  | "recurring";

export type OfflineQueueOp =
  | "skip_recurring"
  | "snooze_recurring"
  | "confirm_recurring"
  | (string & {});

export function detectQueueOp(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  entity: QueueEntity,
): OfflineQueueOp {
  if (
    method === "POST" &&
    /^\/api\/v1\/recurring\/[^/?]+\/skip(?:$|\?)/.test(path)
  ) {
    return "skip_recurring";
  }
  if (
    method === "POST" &&
    /^\/api\/v1\/recurring\/[^/?]+\/snooze(?:$|\?)/.test(path)
  ) {
    return "snooze_recurring";
  }
  if (
    method === "POST" &&
    /^\/api\/v1\/recurring\/[^/?]+\/confirm(?:$|\?)/.test(path)
  ) {
    return "confirm_recurring";
  }
  return `${method} ${entity}`;
}

export interface OfflineQueueItem {
  id: string;
  op: string;
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  payload: unknown;
  temp_id?: string;
  entity: QueueEntity;
  created_at: string;
  retry_count: number;
}

export interface OfflineSyncState {
  pendingCount: number;
  failedCount: number;
  syncing: boolean;
  lastSyncedAt: string | null;
  toastMessage: string | null;
}

export interface QueueExecuteResult {
  status: number;
  data?: unknown;
  error?: string;
}

export type QueueExecutor = (
  item: OfflineQueueItem,
) => Promise<QueueExecuteResult>;

export function isTempId(id: string | undefined | null): boolean {
  return typeof id === "string" && /^-\d+$/.test(id);
}

function generateUUID(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function replaceTempIdDeep(
  value: unknown,
  tempId: string,
  realId: string,
): unknown {
  if (value === tempId) return realId;
  if (Array.isArray(value)) {
    return value.map((item) => replaceTempIdDeep(item, tempId, realId));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = replaceTempIdDeep(v, tempId, realId);
    }
    return out;
  }
  return value;
}

function replaceTempIdInPath(
  path: string,
  tempId: string,
  realId: string,
): string {
  const encoded = encodeURIComponent(tempId);
  return path
    .split(`/${encoded}`)
    .join(`/${encodeURIComponent(realId)}`)
    .split(`/${tempId}`)
    .join(`/${encodeURIComponent(realId)}`);
}

export function detectEntityFromPath(path: string): QueueEntity {
  if (path.startsWith("/api/v1/categories")) return "categories";
  if (path.startsWith("/api/v1/budgets")) return "budgets";
  if (path.startsWith("/api/v1/recurring")) return "recurring";
  return "transactions";
}

export function createMemoryStore(
  initial: Record<string, string> = {},
): KeyValueStore {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    async getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    async setItem(key: string, value: string) {
      map.set(key, value);
    },
    async removeItem(key: string) {
      map.delete(key);
    },
  };
}

export interface OfflineQueueEngine {
  init: () => Promise<void>;
  getQueue: () => OfflineQueueItem[];
  getState: () => OfflineSyncState;
  subscribe: (listener: (state: OfflineSyncState) => void) => () => void;
  dismissToast: () => void;
  nextTempId: () => string;
  enqueueWrite: (input: {
    op: string;
    method: "POST" | "PUT" | "PATCH" | "DELETE";
    path: string;
    payload: unknown;
    entity?: QueueEntity;
    tempId?: string;
    optimisticRecord?: Record<string, unknown>;
  }) => Promise<OfflineQueueItem>;
  getReadCache: <T>(key: string) => Promise<T | null>;
  saveReadCache: (key: string, data: unknown) => Promise<void>;
  reconcileTempId: (tempId: string, realId: string) => Promise<void>;
  clearAll: () => Promise<void>;
  syncQueue: (
    executor: QueueExecutor,
    options?: { manual?: boolean },
  ) => Promise<{ synced: number; dropped: number; remaining: number }>;
}

export function createOfflineQueueEngine(
  storage: KeyValueStore,
  options?: {
    sleep?: (ms: number) => Promise<void>;
    baseBackoffMs?: number;
  },
): OfflineQueueEngine {
  const sleep =
    options?.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const baseBackoffMs = options?.baseBackoffMs ?? 400;

  let initialized = false;
  let initPromise: Promise<void> | null = null;
  let queue: OfflineQueueItem[] = [];
  let cache: Record<string, unknown> = {};
  let nextTempSeq = -1;
  let syncing = false;
  let lastSyncedAt: string | null = null;
  let toastMessage: string | null = null;
  const listeners = new Set<(state: OfflineSyncState) => void>();

  const buildState = (): OfflineSyncState => ({
    pendingCount: queue.length,
    failedCount: queue.filter((it) => it.retry_count >= MAX_OFFLINE_RETRIES)
      .length,
    syncing,
    lastSyncedAt,
    toastMessage,
  });

  const emit = () => {
    const snap = buildState();
    for (const fn of listeners) fn(snap);
  };

  const persistQueue = async () => {
    await storage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  };

  const persistCache = async () => {
    await storage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(cache));
  };

  const init = async () => {
    if (initialized) return;
    if (initPromise) return initPromise;
    initPromise = (async () => {
      try {
        const rawQueue = await storage.getItem(OFFLINE_QUEUE_KEY);
        if (rawQueue) {
          const parsed = JSON.parse(rawQueue);
          if (Array.isArray(parsed)) {
            queue = parsed;
            for (const item of queue) {
              if (isTempId(item.temp_id)) {
                const n = Number(item.temp_id);
                if (n <= nextTempSeq) nextTempSeq = n - 1;
              }
            }
          }
        }
      } catch {
        queue = [];
      }
      try {
        const rawCache = await storage.getItem(OFFLINE_CACHE_KEY);
        if (rawCache) {
          const parsed = JSON.parse(rawCache);
          if (parsed && typeof parsed === "object") {
            cache = parsed as Record<string, unknown>;
          }
        }
      } catch {
        cache = {};
      }
      initialized = true;
      emit();
    })();
    return initPromise;
  };

  const nextTempId = () => {
    const id = String(nextTempSeq);
    nextTempSeq -= 1;
    return id;
  };

  const applyOptimisticToCache = (
    op: string,
    entity: QueueEntity,
    method: "POST" | "PUT" | "PATCH" | "DELETE",
    path: string,
    record?: Record<string, unknown>,
  ) => {
    const targetId = path.split("/").pop()?.split("?")[0] ?? "";

    if (
      op === "skip_recurring" ||
      op === "snooze_recurring" ||
      op === "confirm_recurring"
    ) {
      const segs = path.split("?")[0].split("/");
      const ruleId = decodeURIComponent(segs[segs.length - 2] ?? "");
      const occDate =
        typeof record?.occurrence_date === "string"
          ? record.occurrence_date
          : "";
      for (const [key, val] of Object.entries(cache)) {
        if (
          key.startsWith("/api/v1/recurring/pending") &&
          val &&
          typeof val === "object" &&
          "items" in val
        ) {
          const box = val as {
            pending_recurring_count?: number;
            items: Record<string, unknown>[];
          };
          if (Array.isArray(box.items)) {
            const nextItems = box.items.filter(
              (it) =>
                !(
                  String(it.rule_id) === ruleId &&
                  String(it.occurrence_date) === occDate
                ),
            );
            const removed = box.items.length - nextItems.length;
            cache[key] = {
              ...box,
              items: nextItems,
              pending_recurring_count: Math.max(
                0,
                (box.pending_recurring_count ?? box.items.length) - removed,
              ),
            };
          }
        }
      }
      return;
    }

    for (const [key, val] of Object.entries(cache)) {
      if (
        entity === "transactions" &&
        key.startsWith("/api/v1/transactions?") &&
        !key.startsWith("/api/v1/transactions/search")
      ) {
        if (
          val &&
          typeof val === "object" &&
          "items" in val &&
          Array.isArray((val as { items: unknown[] }).items)
        ) {
          const box = val as {
            start_date?: string;
            end_date?: string;
            items: Record<string, unknown>[];
            totals?: { income: number; expense: number; balance: number };
          };
          const txDate = typeof record?.date === "string" ? record.date : "";
          const inRange =
            !box.start_date ||
            !box.end_date ||
            !txDate ||
            (txDate >= box.start_date && txDate <= box.end_date);

          let items = [...box.items];
          if (method === "POST" && record) {
            if (!inRange) continue;
            items = [record, ...items];
          } else if ((method === "PUT" || method === "PATCH") && record) {
            const exists = items.some((it) => String(it.id) === targetId);
            if (exists && !inRange) {
              items = items.filter((it) => String(it.id) !== targetId);
            } else if (exists) {
              items = items.map((it) =>
                String(it.id) === targetId ? { ...it, ...record } : it,
              );
            } else if (inRange) {
              items = [record, ...items];
            } else {
              continue;
            }
          } else if (method === "DELETE") {
            items = items.filter((it) => String(it.id) !== targetId);
          }
          const updated: Record<string, unknown> = { ...box, items };
          if (box.totals) {
            let income = 0;
            let expense = 0;
            for (const tx of items) {
              const amt = Number(tx.base_amount || tx.amount || 0);
              if (tx.type === "income") income += amt;
              else if (tx.type === "expense") expense += amt;
            }
            income = Math.round(income * 100) / 100;
            expense = Math.round(expense * 100) / 100;
            updated.totals = {
              income,
              expense,
              balance: Math.round((income - expense) * 100) / 100,
            };
          }
          cache[key] = updated;
        }
      } else if (
        (entity === "categories" && key.startsWith("/api/v1/categories")) ||
        (entity === "recurring" &&
          key.startsWith("/api/v1/recurring") &&
          !key.startsWith("/api/v1/recurring/preview") &&
          !key.startsWith("/api/v1/recurring/pending"))
      ) {
        if (Array.isArray(val)) {
          let arr = [...(val as Record<string, unknown>[])];
          if (method === "POST" && record) {
            arr = [record, ...arr];
          } else if ((method === "PUT" || method === "PATCH") && record) {
            arr = arr.map((it) =>
              String(it.id) === targetId ? { ...it, ...record } : it,
            );
          } else if (method === "DELETE") {
            arr = arr.filter((it) => String(it.id) !== targetId);
          }
          cache[key] = arr;
        } else if (
          val &&
          typeof val === "object" &&
          "items" in val &&
          Array.isArray((val as { items: unknown[] }).items)
        ) {
          const box = val as {
            items: Record<string, unknown>[];
            pending_recurring_count?: number;
          };
          let arr = [...box.items];
          if (method === "POST" && record) {
            arr = [record, ...arr];
          } else if ((method === "PUT" || method === "PATCH") && record) {
            arr = arr.map((it) =>
              String(it.id) === targetId ? { ...it, ...record } : it,
            );
          } else if (method === "DELETE") {
            arr = arr.filter((it) => String(it.id) !== targetId);
          }
          cache[key] = { ...box, items: arr };
        }
      } else if (entity === "budgets" && key.startsWith("/api/v1/budgets")) {
        if (
          val &&
          typeof val === "object" &&
          "items" in val &&
          Array.isArray((val as { items: unknown[] }).items)
        ) {
          const box = val as {
            items: { budget: Record<string, unknown>; [k: string]: unknown }[];
          };
          let items = [...box.items];
          if (method === "POST" && record) {
            items = [
              ...items,
              {
                budget: record,
                category_name: "",
                category_icon: "",
                spent: 0,
                remaining: Number(record.amount || 0),
                percentage: 0,
              },
            ];
          } else if ((method === "PUT" || method === "PATCH") && record) {
            items = items.map((it) =>
              String(it.budget?.id) === targetId
                ? { ...it, budget: { ...it.budget, ...record } }
                : it,
            );
          } else if (method === "DELETE") {
            items = items.filter((it) => String(it.budget?.id) !== targetId);
          }
          cache[key] = { ...box, items };
        }
      }
    }
  };

  const reconcileTempId = async (tempId: string, realId: string) => {
    queue = queue.map((item) => ({
      ...item,
      path: replaceTempIdInPath(item.path, tempId, realId),
      payload: replaceTempIdDeep(item.payload, tempId, realId),
    }));
    cache = replaceTempIdDeep(cache, tempId, realId) as Record<string, unknown>;
    await persistQueue();
    await persistCache();
  };

  const enqueueWrite: OfflineQueueEngine["enqueueWrite"] = async (input) => {
    await init();
    const entity = input.entity ?? detectEntityFromPath(input.path);
    const item: OfflineQueueItem = {
      id: generateUUID(),
      op: input.op,
      method: input.method,
      path: input.path,
      payload: input.payload,
      ...(input.tempId ? { temp_id: input.tempId } : {}),
      entity,
      created_at: new Date().toISOString(),
      retry_count: 0,
    };
    queue = [...queue, item];
    applyOptimisticToCache(
      input.op,
      entity,
      input.method,
      input.path,
      input.optimisticRecord,
    );
    await persistQueue();
    await persistCache();
    emit();
    return item;
  };

  const getReadCache = async <T>(key: string): Promise<T | null> => {
    await init();
    return key in cache ? (cache[key] as T) : null;
  };

  const saveReadCache = async (key: string, data: unknown): Promise<void> => {
    await init();
    cache[key] = data;
    await persistCache();
  };

  const syncQueue: OfflineQueueEngine["syncQueue"] = async (
    executor,
    syncOpts,
  ) => {
    await init();
    if (syncing) {
      return { synced: 0, dropped: 0, remaining: queue.length };
    }
    if (syncOpts?.manual) {
      queue = queue.map((it) => ({ ...it, retry_count: 0 }));
      await persistQueue();
    }
    if (queue.length === 0) {
      return { synced: 0, dropped: 0, remaining: 0 };
    }

    syncing = true;
    toastMessage = null;
    emit();

    let synced = 0;
    let dropped = 0;

    try {
      while (queue.length > 0) {
        const current = queue[0];
        if (current.retry_count >= MAX_OFFLINE_RETRIES) {
          break;
        }

        let result: QueueExecuteResult;
        try {
          result = await executor(current);
        } catch (err) {
          result = {
            status: 0,
            error: err instanceof Error ? err.message : "Network error",
          };
        }

        if (result.status >= 200 && result.status < 300) {
          queue = queue.slice(1);
          synced += 1;
          const serverRecord =
            result.data && typeof result.data === "object"
              ? (result.data as Record<string, unknown>)
              : null;
          const serverId =
            typeof serverRecord?.id === "string"
              ? serverRecord.id
              : serverRecord?.rule &&
                  typeof (serverRecord.rule as Record<string, unknown>).id ===
                    "string"
                ? String((serverRecord.rule as Record<string, unknown>).id)
                : null;

          if (current.temp_id && serverId) {
            await reconcileTempId(current.temp_id, serverId);
          } else {
            await persistQueue();
          }
          emit();
          continue;
        }

        // Permanent 4xx client validation/not-found errors -> drop op and notify user via toast.
        // Keep 401/408/429 retryable since they are transient auth/timeout/rate-limit states.
        if (
          result.status >= 400 &&
          result.status < 500 &&
          result.status !== 401 &&
          result.status !== 408 &&
          result.status !== 429
        ) {
          queue = queue.slice(1);
          dropped += 1;
          toastMessage = result.error
            ? `${current.op}: ${result.error}`
            : `Dropped ${current.op} (${result.status})`;
          await persistQueue();
          emit();
          continue;
        }

        // 5xx or network error -> exponential backoff capped at MAX_OFFLINE_RETRIES (3)
        const nextRetry = current.retry_count + 1;
        queue = [{ ...current, retry_count: nextRetry }, ...queue.slice(1)];
        await persistQueue();
        emit();

        if (nextRetry >= MAX_OFFLINE_RETRIES) {
          break;
        }
        await sleep(baseBackoffMs * Math.pow(2, nextRetry - 1));
      }

      if (synced > 0) {
        lastSyncedAt = new Date().toISOString();
      }
    } finally {
      syncing = false;
      emit();
    }

    return { synced, dropped, remaining: queue.length };
  };

  const clearAll = async () => {
    await init();
    queue = [];
    cache = {};
    nextTempSeq = -1;
    lastSyncedAt = null;
    toastMessage = null;
    await storage.removeItem(OFFLINE_QUEUE_KEY);
    await storage.removeItem(OFFLINE_CACHE_KEY);
    emit();
  };

  return {
    init,
    getQueue: () => [...queue],
    getState: buildState,
    subscribe: (listener) => {
      listeners.add(listener);
      listener(buildState());
      return () => {
        listeners.delete(listener);
      };
    },
    dismissToast: () => {
      toastMessage = null;
      emit();
    },
    nextTempId,
    enqueueWrite,
    getReadCache,
    saveReadCache,
    reconcileTempId,
    clearAll,
    syncQueue,
  };
}
