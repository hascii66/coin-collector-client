export interface KeyValueStore {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

export const OFFLINE_QUEUE_KEY = "cc_offline_queue";
export const OFFLINE_CACHE_KEY = "cc_offline_cache";
export const MAX_OFFLINE_RETRIES = 3;

export type QueueEntity =
  | "accounts"
  | "transactions"
  | "categories"
  | "budgets"
  | "recurring"
  | "trips";

export type OfflineQueueOp =
  | "create_account"
  | "update_account"
  | "archive_account"
  | "set_default_account"
  | "create_transaction"
  | "update_transaction"
  | "delete_transaction"
  | "create_budget"
  | "update_budget"
  | "create_recurring"
  | "update_recurring"
  | "skip_recurring"
  | "snooze_recurring"
  | "confirm_recurring"
  | "recurring_edit_this_occurrence"
  | "recurring_split_rule"
  | "create_trip"
  | "update_trip"
  | "delete_trip"
  | "invite_trip_member"
  | "accept_trip_invite"
  | "decline_trip_invite"
  | "remove_trip_member"
  | "create_trip_transaction"
  | "update_trip_transaction"
  | "delete_trip_transaction"
  | "create_trip_budget"
  | "update_trip_budget"
  | "delete_trip_budget"
  | "transfer_trip_ownership"
  | "leave_trip"
  | "end_trip"
  | (string & {});

export function detectQueueOp(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  entity: QueueEntity,
  payload?: unknown,
): OfflineQueueOp {
  const cleanPath = path.split("?")[0];
  if (
    method === "POST" &&
    /^\/api\/v1\/recurring\/[^/]+\/edit-scope$/.test(cleanPath)
  ) {
    const scope =
      payload && typeof payload === "object"
        ? (payload as { scope?: string }).scope
        : undefined;
    if (scope === "this") return "recurring_edit_this_occurrence";
    if (scope === "rule") return "update_recurring";
    return "recurring_split_rule";
  }
  if (
    method === "POST" &&
    /^\/api\/v1\/recurring\/[^/]+\/skip$/.test(cleanPath)
  ) {
    return "skip_recurring";
  }
  if (
    method === "POST" &&
    /^\/api\/v1\/recurring\/[^/]+\/snooze$/.test(cleanPath)
  ) {
    return "snooze_recurring";
  }
  if (
    method === "POST" &&
    /^\/api\/v1\/recurring\/[^/]+\/confirm$/.test(cleanPath)
  ) {
    return "confirm_recurring";
  }
  if (entity === "accounts") {
    if (method === "POST" && /^\/api\/v1\/accounts$/.test(cleanPath)) {
      return "create_account";
    }
    if (
      (method === "PUT" || method === "PATCH") &&
      /^\/api\/v1\/accounts\/[^/]+$/.test(cleanPath)
    ) {
      return "update_account";
    }
    if (method === "DELETE" && /^\/api\/v1\/accounts\/[^/]+$/.test(cleanPath)) {
      return "archive_account";
    }
    if (
      method === "POST" &&
      /^\/api\/v1\/accounts\/[^/]+\/set-default$/.test(cleanPath)
    ) {
      return "set_default_account";
    }
  }
  if (entity === "transactions") {
    if (method === "POST" && /^\/api\/v1\/transactions$/.test(cleanPath)) {
      return "create_transaction";
    }
    if (
      (method === "PUT" || method === "PATCH") &&
      /^\/api\/v1\/transactions\/[^/]+$/.test(cleanPath)
    ) {
      return "update_transaction";
    }
    if (
      method === "DELETE" &&
      /^\/api\/v1\/transactions\/[^/]+$/.test(cleanPath)
    ) {
      return "delete_transaction";
    }
  }
  if (entity === "budgets") {
    if (method === "POST" && /^\/api\/v1\/budgets$/.test(cleanPath)) {
      return "create_budget";
    }
    if (
      (method === "PUT" || method === "PATCH") &&
      /^\/api\/v1\/budgets\/[^/]+$/.test(cleanPath)
    ) {
      return "update_budget";
    }
  }
  if (entity === "recurring") {
    if (method === "POST" && /^\/api\/v1\/recurring$/.test(cleanPath)) {
      return "create_recurring";
    }
    if (
      (method === "PUT" || method === "PATCH") &&
      /^\/api\/v1\/recurring\/[^/]+$/.test(cleanPath)
    ) {
      return "update_recurring";
    }
  }
  if (entity === "trips") {
    if (method === "POST" && /^\/api\/v1\/trips$/.test(cleanPath)) {
      return "create_trip";
    }
    if (
      (method === "PUT" || method === "PATCH") &&
      /^\/api\/v1\/trips\/[^/]+$/.test(cleanPath)
    ) {
      return "update_trip";
    }
    if (method === "DELETE" && /^\/api\/v1\/trips\/[^/]+$/.test(cleanPath)) {
      return "delete_trip";
    }
    if (
      method === "POST" &&
      /^\/api\/v1\/trips\/[^/]+\/transfer-ownership$/.test(cleanPath)
    ) {
      return "transfer_trip_ownership";
    }
    if (
      method === "POST" &&
      /^\/api\/v1\/trips\/[^/]+\/leave$/.test(cleanPath)
    ) {
      return "leave_trip";
    }
    if (method === "POST" && /^\/api\/v1\/trips\/[^/]+\/end$/.test(cleanPath)) {
      return "end_trip";
    }
    if (
      method === "POST" &&
      /^\/api\/v1\/trips\/[^/]+\/invite$/.test(cleanPath)
    ) {
      return "invite_trip_member";
    }
    if (
      method === "POST" &&
      /^\/api\/v1\/trips\/[^/]+\/members\/[^/]+\/accept$/.test(cleanPath)
    ) {
      return "accept_trip_invite";
    }
    if (
      method === "POST" &&
      /^\/api\/v1\/trips\/[^/]+\/members\/[^/]+\/decline$/.test(cleanPath)
    ) {
      return "decline_trip_invite";
    }
    if (
      method === "DELETE" &&
      /^\/api\/v1\/trips\/[^/]+\/members\/[^/]+$/.test(cleanPath)
    ) {
      return "remove_trip_member";
    }
    if (
      method === "POST" &&
      /^\/api\/v1\/trips\/[^/]+\/transactions$/.test(cleanPath)
    ) {
      return "create_trip_transaction";
    }
    if (
      (method === "PUT" || method === "PATCH") &&
      /^\/api\/v1\/trips\/[^/]+\/transactions\/[^/]+$/.test(cleanPath)
    ) {
      return "update_trip_transaction";
    }
    if (
      method === "DELETE" &&
      /^\/api\/v1\/trips\/[^/]+\/transactions\/[^/]+$/.test(cleanPath)
    ) {
      return "delete_trip_transaction";
    }
    if (
      method === "POST" &&
      /^\/api\/v1\/trips\/[^/]+\/budgets$/.test(cleanPath)
    ) {
      return "create_trip_budget";
    }
    if (
      (method === "PUT" || method === "PATCH") &&
      /^\/api\/v1\/trips\/[^/]+\/budgets\/[^/]+$/.test(cleanPath)
    ) {
      return "update_trip_budget";
    }
    if (
      method === "DELETE" &&
      /^\/api\/v1\/trips\/[^/]+\/budgets\/[^/]+$/.test(cleanPath)
    ) {
      return "delete_trip_budget";
    }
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
  const [pathname, query] = path.split("?");
  const encodedTemp = encodeURIComponent(tempId);
  const encodedReal = encodeURIComponent(realId);
  const replacedPath = pathname
    .split("/")
    .map((seg) => (seg === tempId || seg === encodedTemp ? encodedReal : seg))
    .join("/");
  return query !== undefined ? `${replacedPath}?${query}` : replacedPath;
}

export function detectEntityFromPath(path: string): QueueEntity {
  if (path.startsWith("/api/v1/accounts")) return "accounts";
  if (path.startsWith("/api/v1/trips")) return "trips";
  if (path.startsWith("/api/v1/categories")) return "categories";
  if (path.startsWith("/api/v1/budgets")) return "budgets";
  if (path.startsWith("/api/v1/recurring")) return "recurring";
  return "transactions";
}

function itemReferencesTempId(item: OfflineQueueItem, tempId: string): boolean {
  const cleanPath = item.path.split("?")[0];
  const encodedTemp = encodeURIComponent(tempId);
  if (
    cleanPath.split("/").some((seg) => seg === tempId || seg === encodedTemp)
  ) {
    return true;
  }
  return (
    Boolean(item.payload) &&
    typeof item.payload === "object" &&
    (item.payload as Record<string, unknown>).account_id === tempId
  );
}

/** Reorder queued ops so `create_account` always runs before any op referencing its temp ID. */
export function orderQueueForSync(items: OfflineQueueItem[]): OfflineQueueItem[] {
  const next = [...items];
  const creators = next.filter(
    (it) => it.op === "create_account" && isTempId(it.temp_id),
  );
  for (const creator of creators) {
    const tempId = creator.temp_id!;
    const cIdx = next.findIndex((it) => it.id === creator.id);
    const depIdx = next.findIndex(
      (it, idx) =>
        idx < cIdx &&
        it.id !== creator.id &&
        itemReferencesTempId(it, tempId),
    );
    if (depIdx !== -1 && depIdx < cIdx) {
      next.splice(cIdx, 1);
      next.splice(depIdx, 0, creator);
    }
  }
  return next;
}

function doesOpMutateAccount(item: OfflineQueueItem): boolean {
  if (item.entity === "accounts" || item.entity === "transactions") {
    return true;
  }
  if (
    item.op === "confirm_recurring" ||
    item.op === "create_account" ||
    item.op === "update_account" ||
    item.op === "archive_account" ||
    item.op === "delete_account" ||
    item.op === "set_default_account"
  ) {
    return true;
  }
  return (
    Boolean(item.payload) &&
    typeof item.payload === "object" &&
    "account_id" in (item.payload as Record<string, unknown>)
  );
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
  subscribeReconciled: (
    listener: (tempId: string, realId: string) => void,
  ) => () => void;
  subscribeAccountInvalidated: (listener: () => void) => () => void;
  subscribeTransactionDetailInvalidated: (
    listener: (txIds: string[]) => void,
  ) => () => void;
  subscribeEntityInvalidated: (
    listener: (entity: QueueEntity, path: string) => void,
  ) => () => void;
  showToast: (message: string) => void;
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
  invalidateReadCache: (prefix: string) => Promise<void>;
  isMirroredTransaction: (txId: string) => Promise<boolean>;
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
  const reconciledListeners = new Set<
    (tempId: string, realId: string) => void
  >();
  const accountInvalidatedListeners = new Set<() => void>();
  const txDetailInvalidatedListeners = new Set<(txIds: string[]) => void>();
  const entityInvalidatedListeners = new Set<
    (entity: QueueEntity, path: string) => void
  >();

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

    if (entity === "trips") {
      const cleanPath = path.split("?")[0];
      const segs = cleanPath.split("/").filter(Boolean); // ['api','v1','trips', tripId?, ...]
      const tripIdFromPath = segs[3] ? decodeURIComponent(segs[3]) : "";
      const recomputeTripTotals = (txns: Record<string, unknown>[]) => {
        let spent = 0;
        let income = 0;
        for (const tx of txns) {
          const amt = Number(tx.base_amount ?? tx.amount ?? 0);
          if (tx.type === "income") income += amt;
          else if (tx.type === "expense") spent += amt;
        }
        spent = Math.round(spent * 100) / 100;
        income = Math.round(income * 100) / 100;
        return {
          spent_base: spent,
          income_base: income,
          net_base: Math.round((income - spent) * 100) / 100,
          txn_count: txns.length,
        };
      };

      if (op === "create_trip" && record) {
        const id = String(record.id ?? "");
        const summary = {
          ...record,
          member_count: 1,
          txn_count: 0,
          spent_base: 0,
        };
        if (Array.isArray(cache["/api/v1/trips"])) {
          cache["/api/v1/trips"] = [
            summary,
            ...(cache["/api/v1/trips"] as Record<string, unknown>[]),
          ];
        } else {
          cache["/api/v1/trips"] = [summary];
        }
        if (id) {
          const detailKey = `/api/v1/trips/${encodeURIComponent(id)}`;
          cache[detailKey] = {
            ...record,
            members: [],
            totals: {
              spent_base: 0,
              income_base: 0,
              net_base: 0,
              txn_count: 0,
            },
            member_count: 1,
          };
          cache[`${detailKey}/transactions`] = [];
        }
        return;
      }

      if (op === "update_trip" && record) {
        if (Array.isArray(cache["/api/v1/trips"])) {
          cache["/api/v1/trips"] = (
            cache["/api/v1/trips"] as Record<string, unknown>[]
          ).map((t) =>
            String(t.id) === tripIdFromPath ? { ...t, ...record } : t,
          );
        }
        const detailKey = `/api/v1/trips/${encodeURIComponent(tripIdFromPath)}`;
        if (cache[detailKey] && typeof cache[detailKey] === "object") {
          cache[detailKey] = {
            ...(cache[detailKey] as Record<string, unknown>),
            ...record,
          };
        }
        return;
      }

      if (op === "delete_trip") {
        if (Array.isArray(cache["/api/v1/trips"])) {
          cache["/api/v1/trips"] = (
            cache["/api/v1/trips"] as Record<string, unknown>[]
          ).filter((t) => String(t.id) !== tripIdFromPath);
        }
        const prefix = `/api/v1/trips/${encodeURIComponent(tripIdFromPath)}`;
        for (const k of Object.keys(cache)) {
          if (k === prefix || k.startsWith(`${prefix}/`)) {
            delete cache[k];
          }
        }
        return;
      }

      if (
        op === "invite_trip_member" ||
        op === "accept_trip_invite" ||
        op === "decline_trip_invite" ||
        op === "remove_trip_member"
      ) {
        const memberId = segs[5] ? decodeURIComponent(segs[5]) : "";
        const detailKey = `/api/v1/trips/${encodeURIComponent(tripIdFromPath)}`;
        const updateMembers = (members: Record<string, unknown>[]) => {
          if (op === "invite_trip_member" && record) {
            return [...members, record];
          }
          if (op === "accept_trip_invite") {
            return members.map((m) =>
              String(m.id) === memberId
                ? {
                    ...m,
                    status: "accepted",
                    joined_at: new Date().toISOString(),
                  }
                : m,
            );
          }
          if (op === "decline_trip_invite") {
            return members.map((m) =>
              String(m.id) === memberId ? { ...m, status: "declined" } : m,
            );
          }
          if (op === "remove_trip_member") {
            return members.filter((m) => String(m.id) !== memberId);
          }
          return members;
        };

        const detail = cache[detailKey] as
          | { members?: Record<string, unknown>[]; [k: string]: unknown }
          | undefined;
        if (detail && Array.isArray(detail.members)) {
          const nextMembers = updateMembers(detail.members);
          cache[detailKey] = {
            ...detail,
            members: nextMembers,
            member_count: nextMembers.filter((m) => m.status === "accepted")
              .length,
          };
        }
        if (Array.isArray(cache["/api/v1/trips"])) {
          cache["/api/v1/trips"] = (
            cache["/api/v1/trips"] as Record<string, unknown>[]
          ).map((t) => {
            if (String(t.id) !== tripIdFromPath) return t;
            if (Array.isArray(t.members)) {
              const nextMembers = updateMembers(
                t.members as Record<string, unknown>[],
              );
              return {
                ...t,
                members: nextMembers,
                member_count: nextMembers.filter((m) => m.status === "accepted")
                  .length,
              };
            }
            return t;
          });
        }
        if (
          (op === "accept_trip_invite" || op === "decline_trip_invite") &&
          Array.isArray(cache["/api/v1/trips/invites"])
        ) {
          cache["/api/v1/trips/invites"] = (
            cache["/api/v1/trips/invites"] as { member?: { id?: string } }[]
          ).filter((inv) => String(inv.member?.id) !== memberId);
        }
        return;
      }

      if (
        op === "create_trip_transaction" ||
        op === "update_trip_transaction" ||
        op === "delete_trip_transaction"
      ) {
        const txPrefix = `/api/v1/trips/${encodeURIComponent(tripIdFromPath)}/transactions`;
        let latestList: Record<string, unknown>[] | null = null;
        for (const [k, val] of Object.entries(cache)) {
          if (
            (k === txPrefix || k.startsWith(`${txPrefix}?`)) &&
            Array.isArray(val)
          ) {
            let arr = [...(val as Record<string, unknown>[])];
            if (op === "create_trip_transaction" && record) {
              arr = [record, ...arr];
            } else if (op === "update_trip_transaction" && record) {
              arr = arr.map((it) =>
                String(it.id) === targetId ? { ...it, ...record } : it,
              );
            } else if (op === "delete_trip_transaction") {
              arr = arr.filter((it) => String(it.id) !== targetId);
            }
            cache[k] = arr;
            if (k === txPrefix) latestList = arr;
          }
        }
        if (latestList) {
          const totals = recomputeTripTotals(latestList);
          const detailKey = `/api/v1/trips/${encodeURIComponent(tripIdFromPath)}`;
          if (cache[detailKey] && typeof cache[detailKey] === "object") {
            cache[detailKey] = {
              ...(cache[detailKey] as Record<string, unknown>),
              totals,
            };
          }
          if (Array.isArray(cache["/api/v1/trips"])) {
            cache["/api/v1/trips"] = (
              cache["/api/v1/trips"] as Record<string, unknown>[]
            ).map((t) =>
              String(t.id) === tripIdFromPath
                ? {
                    ...t,
                    spent_base: totals.spent_base,
                    txn_count: totals.txn_count,
                  }
                : t,
            );
          }
        }
        return;
      }

      if (
        op === "create_trip_budget" ||
        op === "update_trip_budget" ||
        op === "delete_trip_budget"
      ) {
        const budKey = `/api/v1/trips/${encodeURIComponent(tripIdFromPath)}/budgets`;
        const bid = segs[5] ? decodeURIComponent(segs[5]) : targetId;
        const list = Array.isArray(cache[budKey])
          ? [...(cache[budKey] as Record<string, unknown>[])]
          : [];
        if (op === "create_trip_budget" && record) {
          cache[budKey] = [...list, record];
        } else if (op === "update_trip_budget" && record) {
          cache[budKey] = list.map((b) => {
            if (String(b.id) !== bid) return b;
            const nextBudget = Number(record.budget ?? b.budget ?? 0);
            const spent = Number(b.spent_base ?? 0);
            const rem = Math.round((nextBudget - spent) * 100) / 100;
            const pct =
              nextBudget > 0
                ? Math.round((spent / nextBudget) * 10000) / 100
                : 0;
            return {
              ...b,
              ...record,
              budget: nextBudget,
              remaining: rem,
              percentage: pct,
            };
          });
        } else if (op === "delete_trip_budget") {
          cache[budKey] = list.filter((b) => String(b.id) !== bid);
        }
        return;
      }
      return;
    }

    if (entity === "accounts") {
      const cleanPath = path.split("?")[0];
      const segs = cleanPath.split("/").filter(Boolean);
      const accountIdFromPath = segs[3] ? decodeURIComponent(segs[3]) : targetId;
      for (const [key, val] of Object.entries(cache)) {
        if (!key.startsWith("/api/v1/accounts")) continue;
        if (Array.isArray(val)) {
          let arr = [...(val as Record<string, unknown>[])];
          if (op === "create_account" && record) {
            if (record.is_default === true) {
              arr = arr.map((it) => ({ ...it, is_default: false }));
              arr = [record, ...arr];
            } else {
              arr = [...arr, record];
            }
          } else if (op === "update_account" && record) {
            const makesDefault = record.is_default === true;
            arr = arr.map((it) => {
              if (String(it.id) === accountIdFromPath) return { ...it, ...record };
              return makesDefault ? { ...it, is_default: false } : it;
            });
          } else if (op === "set_default_account") {
            arr = arr.map((it) => ({
              ...it,
              is_default: String(it.id) === accountIdFromPath,
            }));
          } else if (op === "archive_account" || op === "delete_account") {
            if (key.includes("include_archived=true")) {
              arr = arr.map((it) =>
                String(it.id) === accountIdFromPath
                  ? { ...it, is_archived: true, is_default: false }
                  : it,
              );
            } else {
              arr = arr.filter((it) => String(it.id) !== accountIdFromPath);
            }
          }
          cache[key] = arr;
        } else if (
          val &&
          typeof val === "object" &&
          key === `/api/v1/accounts/${encodeURIComponent(accountIdFromPath)}`
        ) {
          const objVal = val as Record<string, unknown>;
          if (op === "update_account" && record) {
            cache[key] = { ...objVal, ...record };
          } else if (op === "set_default_account") {
            cache[key] = { ...objVal, is_default: true };
          } else if (op === "archive_account" || op === "delete_account") {
            cache[key] = { ...objVal, is_archived: true, is_default: false };
          }
        }
      }
      return;
    }

    if (entity === "transactions") {
      const detailKey = `/api/v1/transactions/${encodeURIComponent(targetId)}`;
      if ((method === "PUT" || method === "PATCH") && record && cache[detailKey] && typeof cache[detailKey] === "object") {
        cache[detailKey] = {
          ...(cache[detailKey] as Record<string, unknown>),
          ...record,
        };
      } else if (method === "DELETE") {
        delete cache[detailKey];
      }
    }

    if (
      op === "recurring_edit_this_occurrence" ||
      op === "recurring_split_rule"
    ) {
      const cleanPath = path.split("?")[0];
      const segs = cleanPath.split("/").filter(Boolean);
      const parentRuleId = segs[3] ? decodeURIComponent(segs[3]) : targetId;
      const occFromKey =
        typeof record?.recurring_occurrence_key === "string"
          ? record.recurring_occurrence_key.split(":")[1] ?? ""
          : "";
      const occDate =
        typeof record?.split_from_date === "string"
          ? record.split_from_date
          : typeof record?.date === "string"
            ? record.date
            : occFromKey;
      if (op === "recurring_split_rule" && record && occDate) {
        const dt = new Date(`${occDate}T00:00:00Z`);
        dt.setUTCDate(dt.getUTCDate() - 1);
        const parentEnd = dt.toISOString().slice(0, 10);
        for (const [key, val] of Object.entries(cache)) {
          if (
            !key.startsWith("/api/v1/recurring") ||
            key.startsWith("/api/v1/recurring/preview") ||
            key.startsWith("/api/v1/recurring/pending")
          ) {
            continue;
          }
          if (Array.isArray(val)) {
            cache[key] = [
              record,
              ...(val as Record<string, unknown>[]).map((it) =>
                String(it.id) === parentRuleId
                  ? { ...it, end_date: parentEnd }
                  : it,
              ),
            ];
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
            cache[key] = {
              ...box,
              items: [
                record,
                ...box.items.map((it) =>
                  String(it.id) === parentRuleId
                    ? { ...it, end_date: parentEnd }
                    : it,
                ),
              ],
            };
          }
        }
      } else if (op === "recurring_edit_this_occurrence" && record && occDate) {
        const occKey = `${parentRuleId}:${occDate}`;
        for (const [key, val] of Object.entries(cache)) {
          if (
            !key.startsWith("/api/v1/transactions?") ||
            key.startsWith("/api/v1/transactions/search")
          ) {
            continue;
          }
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
            };
            const inRange =
              !box.start_date ||
              !box.end_date ||
              (occDate >= box.start_date && occDate <= box.end_date);
            if (!inRange) continue;
            const hasKey = box.items.some(
              (it) => it.recurring_occurrence_key === occKey,
            );
            const nextItems = hasKey
              ? box.items.map((it) =>
                  it.recurring_occurrence_key === occKey
                    ? { ...it, ...record, id: it.id }
                    : it,
                )
              : [record, ...box.items];
            cache[key] = { ...box, items: nextItems };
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

  const deleteCachePrefix = (prefix: string): boolean => {
    let changed = false;
    for (const key of Object.keys(cache)) {
      if (
        key === prefix ||
        key.startsWith(`${prefix}?`) ||
        key.startsWith(`${prefix}/`)
      ) {
        delete cache[key];
        changed = true;
      }
    }
    return changed;
  };

  const collectAffectedTransactionIds = (tempId: string): string[] => {
    const affected = new Set<string>();
    for (const item of queue) {
      if (
        item.entity === "transactions" &&
        item.payload &&
        typeof item.payload === "object" &&
        (item.payload as Record<string, unknown>).account_id === tempId
      ) {
        if (item.temp_id) {
          affected.add(item.temp_id);
        } else {
          const clean = item.path.split("?")[0];
          const seg = clean.split("/").pop();
          if (seg && seg !== "transactions") affected.add(decodeURIComponent(seg));
        }
      }
    }
    for (const [k, v] of Object.entries(cache)) {
      if (
        k.startsWith("/api/v1/transactions/") &&
        !k.startsWith("/api/v1/transactions/search") &&
        v &&
        typeof v === "object" &&
        (v as Record<string, unknown>).account_id === tempId
      ) {
        const rawId = decodeURIComponent(k.slice("/api/v1/transactions/".length));
        if (rawId) affected.add(rawId);
      } else if (
        k.startsWith("/api/v1/transactions?") &&
        v &&
        typeof v === "object" &&
        "items" in v &&
        Array.isArray((v as { items: unknown[] }).items)
      ) {
        for (const row of (v as { items: Record<string, unknown>[] }).items) {
          if (row && typeof row === "object" && row.account_id === tempId && row.id) {
            affected.add(String(row.id));
          }
        }
      }
    }
    return [...affected];
  };

  const reconcileTempId = async (tempId: string, realId: string) => {
    const rawAffectedTxIds = collectAffectedTransactionIds(tempId);
    queue = queue.map((item) => ({
      ...item,
      path: replaceTempIdInPath(item.path, tempId, realId),
      payload: replaceTempIdDeep(item.payload, tempId, realId),
    }));
    const nextCache: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(cache)) {
      const nextKey = replaceTempIdInPath(k, tempId, realId);
      nextCache[nextKey] = replaceTempIdDeep(v, tempId, realId);
    }
    cache = nextCache;
    const finalAffectedTxIds = rawAffectedTxIds.map((id) =>
      id === tempId ? realId : id,
    );
    for (const txId of finalAffectedTxIds) {
      delete cache[`/api/v1/transactions/${encodeURIComponent(txId)}`];
    }
    await persistQueue();
    await persistCache();
    for (const fn of reconciledListeners) fn(tempId, realId);
    if (finalAffectedTxIds.length > 0) {
      const uniqueIds = Array.from(new Set(finalAffectedTxIds));
      for (const fn of txDetailInvalidatedListeners) fn(uniqueIds);
    }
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
    queue = orderQueueForSync([...queue, item]);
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

  const invalidateReadCache = async (prefix: string): Promise<void> => {
    await init();
    if (deleteCachePrefix(prefix)) {
      await persistCache();
    }
  };

  const isMirroredTransaction = async (txId: string): Promise<boolean> => {
    await init();
    const direct = cache[`/api/v1/transactions/${encodeURIComponent(txId)}`];
    if (
      direct &&
      typeof direct === "object" &&
      Boolean((direct as Record<string, unknown>).trip_transaction_id)
    ) {
      return true;
    }
    for (const [key, val] of Object.entries(cache)) {
      if (!key.startsWith("/api/v1/transactions")) continue;
      const list = Array.isArray(val)
        ? val
        : val &&
            typeof val === "object" &&
            "items" in val &&
            Array.isArray((val as { items: unknown[] }).items)
          ? (val as { items: unknown[] }).items
          : null;
      if (!list) continue;
      for (const row of list) {
        if (
          row &&
          typeof row === "object" &&
          String((row as Record<string, unknown>).id) === txId &&
          Boolean((row as Record<string, unknown>).trip_transaction_id)
        ) {
          return true;
        }
      }
    }
    return false;
  };

  const syncQueue: OfflineQueueEngine["syncQueue"] = async (
    executor,
    syncOpts,
  ) => {
    await init();
    if (syncing) {
      return { synced: 0, dropped: 0, remaining: queue.length };
    }
    const ordered = orderQueueForSync(queue);
    if (ordered.some((it, i) => it.id !== queue[i]?.id)) {
      queue = ordered;
      await persistQueue();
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
    let accountCacheInvalidated = false;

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
            typeof serverRecord?.child_rule_id === "string"
              ? serverRecord.child_rule_id
              : typeof serverRecord?.transaction_id === "string"
                ? serverRecord.transaction_id
                : typeof serverRecord?.id === "string"
                  ? serverRecord.id
                  : serverRecord?.rule &&
                      typeof (serverRecord.rule as Record<string, unknown>).id ===
                        "string"
                    ? String((serverRecord.rule as Record<string, unknown>).id)
                    : serverRecord?.member &&
                        typeof (
                          serverRecord.member as Record<string, unknown>
                        ).id === "string"
                      ? String(
                          (serverRecord.member as Record<string, unknown>).id,
                        )
                      : null;

          const payloadAcc =
            current.payload && typeof current.payload === "object"
              ? (current.payload as Record<string, unknown>).account_id
              : undefined;
          const serverAcc =
            serverRecord && typeof serverRecord.account_id === "string"
              ? serverRecord.account_id
              : undefined;
          const txAccChanged =
            current.entity === "transactions" &&
            Boolean(serverAcc) &&
            serverAcc !== payloadAcc;

          let cacheMutated = false;
          if (doesOpMutateAccount(current)) {
            if (deleteCachePrefix("/api/v1/accounts")) {
              cacheMutated = true;
            }
            accountCacheInvalidated = true;
          }

          if (
            current.op === "recurring_split_rule" ||
            current.op === "recurring_edit_this_occurrence"
          ) {
            if (deleteCachePrefix("/api/v1/recurring")) cacheMutated = true;
            if (deleteCachePrefix("/api/v1/transactions")) cacheMutated = true;
          }

          if (current.temp_id && serverId) {
            await reconcileTempId(current.temp_id, serverId);
          } else {
            await persistQueue();
            if (cacheMutated) {
              await persistCache();
            }
          }
          if (txAccChanged) {
            const rawTxId =
              serverId ??
              current.temp_id ??
              decodeURIComponent(current.path.split("?")[0].split("/").pop() ?? "");
            if (rawTxId) {
              if (deleteCachePrefix(`/api/v1/transactions/${encodeURIComponent(rawTxId)}`)) {
                await persistCache();
              }
              for (const fn of txDetailInvalidatedListeners) fn([rawTxId]);
            }
          }
          if (accountCacheInvalidated) {
            accountCacheInvalidated = false;
            for (const fn of accountInvalidatedListeners) fn();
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
          let dropCacheCleared = false;
          if (current.entity === "trips") {
            const tripSegs = current.path.split("?")[0].split("/").filter(Boolean);
            const droppedTripId = tripSegs[3] ? decodeURIComponent(tripSegs[3]) : "";
            if (deleteCachePrefix("/api/v1/trips/invites")) dropCacheCleared = true;
            if (droppedTripId) {
              if (deleteCachePrefix(`/api/v1/trips/${encodeURIComponent(droppedTripId)}`)) {
                dropCacheCleared = true;
              }
            }
            if (deleteCachePrefix("/api/v1/trips")) dropCacheCleared = true;
          } else {
            dropCacheCleared = deleteCachePrefix(`/api/v1/${current.entity}`);
          }
          await persistQueue();
          if (dropCacheCleared) {
            await persistCache();
          }
          for (const fn of entityInvalidatedListeners) {
            fn(current.entity, current.path);
          }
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
    subscribeReconciled: (listener) => {
      reconciledListeners.add(listener);
      return () => {
        reconciledListeners.delete(listener);
      };
    },
    subscribeAccountInvalidated: (listener) => {
      accountInvalidatedListeners.add(listener);
      return () => {
        accountInvalidatedListeners.delete(listener);
      };
    },
    subscribeTransactionDetailInvalidated: (listener) => {
      txDetailInvalidatedListeners.add(listener);
      return () => {
        txDetailInvalidatedListeners.delete(listener);
      };
    },
    subscribeEntityInvalidated: (listener) => {
      entityInvalidatedListeners.add(listener);
      return () => {
        entityInvalidatedListeners.delete(listener);
      };
    },
    showToast: (message: string) => {
      toastMessage = message;
      emit();
    },
    dismissToast: () => {
      toastMessage = null;
      emit();
    },
    nextTempId,
    enqueueWrite,
    getReadCache,
    saveReadCache,
    invalidateReadCache,
    isMirroredTransaction,
    reconcileTempId,
    clearAll,
    syncQueue,
  };
}
