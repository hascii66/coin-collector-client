import { supabase } from "./supabase";
import { normalizeApiBaseUrl } from "../utils/mappers";
import {
  createOfflineQueueEngine,
  detectEntityFromPath,
  detectQueueOp,
  isTempId,
  type OfflineSyncState,
  type QueueEntity,
  type QueueExecuteResult,
} from "../utils/offlineQueueEngine";
import { platformOfflineStorage } from "../utils/offlineStorage";

const API_BASE_URL = normalizeApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL);

const offlineEngine = createOfflineQueueEngine(platformOfflineStorage);
let networkOnline = true;

export function setApiNetworkOnline(online: boolean): void {
  networkOnline = online;
}

export function initOfflineQueue(): Promise<void> {
  return offlineEngine.init();
}

export function subscribeOfflineQueue(
  listener: (state: OfflineSyncState) => void,
): () => void {
  return offlineEngine.subscribe(listener);
}

export function subscribeTempIdReconciled(
  listener: (tempId: string, realId: string) => void,
): () => void {
  return offlineEngine.subscribeReconciled(listener);
}

export function subscribeAccountCacheInvalidated(
  listener: () => void,
): () => void {
  return offlineEngine.subscribeAccountInvalidated(listener);
}

export function subscribeTransactionDetailInvalidated(
  listener: (txIds: string[]) => void,
): () => void {
  return offlineEngine.subscribeTransactionDetailInvalidated(listener);
}

export function subscribeOfflineEntityInvalidated(
  listener: (entity: QueueEntity, path: string) => void,
): () => void {
  return offlineEngine.subscribeEntityInvalidated(listener);
}

export function invalidateOfflineCache(prefix: string): Promise<void> {
  return offlineEngine.invalidateReadCache(prefix);
}

export function dismissOfflineToast(): void {
  offlineEngine.dismissToast();
}

export function clearOfflineData(): Promise<void> {
  return offlineEngine.clearAll();
}

function isLikelyNetworkError(err: unknown): boolean {
  if (!networkOnline) return true;
  if (err instanceof TypeError) return true;
  if (
    err instanceof Error &&
    /network|failed to fetch|offline|load failed/i.test(err.message)
  ) {
    return true;
  }
  return false;
}

const EXPIRY_SKEW_SECONDS = 30;
let refreshInFlight: Promise<string | null> | null = null;

function isPermanentAuthError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const status = (err as { status?: unknown }).status;
  return typeof status === "number" && status >= 400 && status < 500;
}

async function signOutLocally(): Promise<void> {
  if (typeof supabase.auth.signOut !== "function") return;
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Ignore local sign-out cleanup failures.
  }
}

async function refreshAccessToken(): Promise<string | null> {
  if (!networkOnline || typeof supabase.auth.refreshSession !== "function") {
    return null;
  }
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const { data, error } = await supabase.auth.refreshSession();
      const nextToken = data?.session?.access_token ?? null;
      if (!error && nextToken) {
        return nextToken;
      }
      if (!error || isPermanentAuthError(error)) {
        await signOutLocally();
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function getValidAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session?.access_token) {
    return refreshAccessToken();
  }
  const expiresAt = session.expires_at;
  if (
    networkOnline &&
    typeof expiresAt === "number" &&
    expiresAt <= Math.floor(Date.now() / 1000) + EXPIRY_SKEW_SECONDS
  ) {
    const refreshed = await refreshAccessToken();
    return refreshed ?? session.access_token;
  }
  return session.access_token;
}

async function fetchWithToken(
  path: string,
  init: RequestInit,
  token: string,
): Promise<Response> {
  const isFormData =
    typeof FormData !== "undefined" && init.body instanceof FormData;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    ...(init.body && !isFormData ? { "Content-Type": "application/json" } : {}),
    ...((init.headers as Record<string, string>) ?? {}),
  };
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });
}

async function rawExecute(
  path: string,
  init: RequestInit = {},
): Promise<QueueExecuteResult> {
  const token = await getValidAccessToken();
  if (!token) {
    return { status: 401, error: "Not authenticated" };
  }

  let res = await fetchWithToken(path, init, token);

  // On 401, refresh the Supabase JWT once (single-flight) and retry once.
  if (res.status === 401 && networkOnline) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await fetchWithToken(path, init, refreshed);
    } else {
      return { status: 401, error: "Session expired. Please sign in again." };
    }
  }

  if (res.status === 204) {
    return { status: 204, data: undefined };
  }

  const text = await res.text();
  const trimmed = text.trim();
  if (/^<!doctype\s+html|^<html/i.test(trimmed)) {
    return {
      status: res.status || 502,
      error: `API error (${res.status}): received HTML instead of JSON — check EXPO_PUBLIC_API_BASE_URL`,
    };
  }

  let parsed: unknown = null;
  if (trimmed) {
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      parsed = { error: trimmed };
    }
  }

  if (!res.ok) {
    const errMsg =
      typeof parsed === "object" && parsed !== null && "error" in parsed
        ? String((parsed as { error: unknown }).error)
        : `Request failed (${res.status})`;
    return { status: res.status, error: errMsg };
  }

  return { status: res.status, data: parsed };
}

export class ApiHttpError extends Error {
  status: number;
  retryAfterSeconds?: number;
  constructor(status: number, message: string, retryAfterSeconds?: number) {
    super(message);
    this.name = "ApiHttpError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function parseRetryAfterHeader(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^\d+$/.test(trimmed)) {
    const secs = Number(trimmed);
    return Number.isFinite(secs) && secs > 0 ? secs : undefined;
  }
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    const diff = Math.ceil((dateMs - Date.now()) / 1000);
    return diff > 0 ? diff : undefined;
  }
  return undefined;
}

export async function apiRequestRaw(
  path: string,
  init: RequestInit = {},
): Promise<{
  text: string;
  contentType: string | null;
  contentDisposition: string | null;
}> {
  if (!networkOnline) {
    throw new ApiHttpError(0, "Offline — export requires a network connection");
  }
  const token = await getValidAccessToken();
  if (!token) {
    throw new ApiHttpError(401, "Not authenticated");
  }

  let res: Response;
  try {
    res = await fetchWithToken(path, init, token);
  } catch (e) {
    if (isLikelyNetworkError(e)) {
      throw new ApiHttpError(0, "Offline — connection lost");
    }
    throw e;
  }
  if (res.status === 401 && networkOnline) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      try {
        res = await fetchWithToken(path, init, refreshed);
      } catch (e) {
        if (isLikelyNetworkError(e)) {
          throw new ApiHttpError(0, "Offline — connection lost");
        }
        throw e;
      }
    } else {
      throw new ApiHttpError(401, "Session expired. Please sign in again.");
    }
  }

  const text = await res.text();
  const trimmed = text.trim();
  if (/^<!doctype\s+html|^<html/i.test(trimmed)) {
    throw new ApiHttpError(
      res.status || 502,
      `API error (${res.status}): received HTML instead of expected payload`,
    );
  }

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    if (trimmed) {
      try {
        const parsed = JSON.parse(trimmed) as { error?: unknown };
        if (
          parsed &&
          typeof parsed === "object" &&
          "error" in parsed &&
          parsed.error
        ) {
          errMsg = String(parsed.error);
        }
      } catch {
        errMsg = trimmed;
      }
    }
    const retryAfter = parseRetryAfterHeader(
      res.headers?.get?.("retry-after") ?? null,
    );
    throw new ApiHttpError(res.status, errMsg, retryAfter);
  }

  return {
    text,
    contentType: res.headers.get("content-type"),
    contentDisposition: res.headers.get("content-disposition"),
  };
}

// Import requires live server validation & idempotency; never queue offline.
export async function apiRequestMultipart<T>(
  path: string,
  formData: FormData,
): Promise<T> {
  if (!networkOnline) {
    throw new ApiHttpError(0, "Import requires a connection");
  }
  const res = await apiRequestRaw(path, {
    method: "POST",
    body: formData,
  });
  return (res.text.trim() ? JSON.parse(res.text) : {}) as T;
}

export async function syncOfflineQueue(
  manual = false,
): Promise<{ synced: number; dropped: number; remaining: number }> {
  if (!networkOnline) {
    const st = offlineEngine.getState();
    return { synced: 0, dropped: 0, remaining: st.pendingCount };
  }
  return offlineEngine.syncQueue(
    (item) =>
      rawExecute(item.path, {
        method: item.method,
        ...(item.payload !== undefined && item.method !== "DELETE"
          ? { body: JSON.stringify(item.payload) }
          : {}),
      }),
    { manual },
  );
}

function normalizeCacheKey(path: string): string {
  // Strip dynamic tz_offset so cached reads match reliably across offline lookups.
  return path.replace(/([?&])tz_offset=-?\d+&?/g, "$1").replace(/[?&]$/, "");
}

function buildOptimisticResult<T>(
  op: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  payload: unknown,
  tempId?: string,
): { result: T; record?: Record<string, unknown> } {
  if (method === "DELETE") {
    return { result: undefined as T };
  }
  const obj =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};
  const cleanPath = path.split("?")[0];
  const segs = cleanPath.split("/").filter(Boolean);
  const id = tempId ?? segs[segs.length - 1] ?? offlineEngine.nextTempId();
  const now = new Date().toISOString();

  if (path === "/api/v1/recurring/presets/salary") {
    const rule = {
      id,
      user_id: "offline",
      type: "income",
      amount: Number(obj.amount || 0),
      category_id: "salary-preset",
      note: String(obj.note || "Salary"),
      frequency: "monthly",
      interval_count: 1,
      day_of_month: Number(obj.day_of_month || 1),
      start_date: String(obj.start_date || now.slice(0, 10)),
      end_date: null,
      next_run_date: String(obj.start_date || now.slice(0, 10)),
      generated_transaction_id: null,
      is_active: true,
      created_at: now,
    };
    return { result: { rule, created: true } as T, record: rule };
  }

  if (op === "create_trip") {
    const trip: Record<string, unknown> = {
      id,
      owner_user_id: "offline",
      name: String(obj.name || ""),
      start_date: String(obj.start_date || now.slice(0, 10)),
      end_date: (obj.end_date as string | null | undefined) ?? null,
      base_currency: String(obj.base_currency || "THB"),
      budget_amount: (obj.budget_amount as number | null | undefined) ?? null,
      is_active: true,
      created_at: now,
      updated_at: now,
    };
    return { result: trip as T, record: trip };
  }

  if (op === "create_trip_transaction" || op === "update_trip_transaction") {
    const tripId = segs[3] ? decodeURIComponent(segs[3]) : "";
    const origAmt = Number(obj.original_amount ?? 0);
    const rate = Number(obj.exchange_rate ?? 1);
    const baseAmt =
      obj.base_amount !== undefined && obj.base_amount !== null
        ? Number(obj.base_amount)
        : Math.round(origAmt * rate * 100) / 100;
    const txn: Record<string, unknown> = {
      ...obj,
      id,
      trip_id: tripId,
      user_id: "offline",
      paid_by_user_id: String(obj.paid_by_user_id || "offline"),
      amount: baseAmt,
      base_amount: baseAmt,
      created_at: now,
      updated_at: now,
    };
    return { result: txn as T, record: txn };
  }

  if (op === "invite_trip_member") {
    const tripId = segs[3] ? decodeURIComponent(segs[3]) : "";
    const member: Record<string, unknown> = {
      id,
      trip_id: tripId,
      user_id: null,
      role: "member",
      status: "pending",
      invited_by_user_id: "offline",
      invited_email: String(obj.email || ""),
      joined_at: null,
      created_at: now,
    };
    return { result: { member, created: true } as T, record: member };
  }

  if (op === "accept_trip_invite" || op === "decline_trip_invite") {
    const tripId = segs[3] ? decodeURIComponent(segs[3]) : "";
    const memberId = segs[5] ? decodeURIComponent(segs[5]) : id;
    const member: Record<string, unknown> = {
      id: memberId,
      trip_id: tripId,
      role: "member",
      status: op === "accept_trip_invite" ? "accepted" : "declined",
      joined_at: op === "accept_trip_invite" ? now : null,
    };
    return { result: member as T, record: member };
  }

  if (op === "create_trip_budget" || op === "update_trip_budget") {
    const tripId = segs[3] ? decodeURIComponent(segs[3]) : "";
    const amount = Number(obj.amount ?? 0);
    const budget: Record<string, unknown> = {
      id,
      trip_id: tripId,
      category_id: (obj.category_id as string | null | undefined) ?? null,
      name: obj.category_id ? "" : "Overall",
      color: "",
      budget: amount,
      spent_base: 0,
      remaining: amount,
      percentage: 0,
      created_at: now,
      updated_at: now,
    };
    return { result: budget as T, record: budget };
  }

  if (op === "recurring_split_rule") {
    const parentRuleId = segs[3] ? decodeURIComponent(segs[3]) : "";
    const occDate =
      typeof obj.occurrence_date === "string"
        ? obj.occurrence_date
        : now.slice(0, 10);
    const changes =
      obj.changes && typeof obj.changes === "object"
        ? (obj.changes as Record<string, unknown>)
        : {};
    const childRule: Record<string, unknown> = {
      ...changes,
      id,
      user_id: "offline",
      parent_rule_id: parentRuleId,
      split_from_date: occDate,
      start_date: occDate,
      next_run_date: occDate,
      is_active: true,
      created_at: now,
    };
    return {
      result: {
        id,
        scope: "this_and_future",
        parent_rule_id: parentRuleId,
        child_rule_id: id,
        occurrence_date: occDate,
        child_rule: childRule,
      } as T,
      record: childRule,
    };
  }

  if (op === "recurring_edit_this_occurrence") {
    const parentRuleId = segs[3] ? decodeURIComponent(segs[3]) : "";
    const occDate =
      typeof obj.occurrence_date === "string"
        ? obj.occurrence_date
        : now.slice(0, 10);
    const changes =
      obj.changes && typeof obj.changes === "object"
        ? (obj.changes as Record<string, unknown>)
        : {};
    const txRecord: Record<string, unknown> = {
      ...changes,
      id,
      user_id: "offline",
      date: occDate,
      recurring_occurrence_key: `${parentRuleId}:${occDate}`,
      created_at: now,
      updated_at: now,
    };
    return {
      result: {
        scope: "this",
        parent_rule_id: parentRuleId,
        transaction_id: id,
        occurrence_date: occDate,
      } as T,
      record: txRecord,
    };
  }

  if (op === "create_account") {
    const opening = Number(obj.opening_balance ?? 0);
    const account: Record<string, unknown> = {
      id,
      user_id: "offline",
      name: String(obj.name || ""),
      kind: String(obj.kind || "cash"),
      currency: String(obj.currency || "THB"),
      opening_balance: opening,
      balance: opening,
      is_default: Boolean(obj.is_default ?? false),
      is_archived: false,
      color: String(obj.color || "#1B7A82"),
      created_at: now,
      updated_at: now,
    };
    return { result: account as T, record: account };
  }

  if (op === "update_account") {
    const accountId = segs[3] ? decodeURIComponent(segs[3]) : id;
    const account: Record<string, unknown> = {
      ...obj,
      id: accountId,
      updated_at: now,
    };
    return { result: account as T, record: account };
  }

  if (op === "set_default_account") {
    const accountId = segs[3] ? decodeURIComponent(segs[3]) : "";
    const account: Record<string, unknown> = {
      id: accountId,
      is_default: true,
      updated_at: now,
    };
    return { result: account as T, record: account };
  }

  const record: Record<string, unknown> = {
    ...obj,
    id,
    user_id: "offline",
    created_at: now,
    updated_at: now,
  };
  return { result: record as T, record };
}

async function enqueueOfflineWrite<T>(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  init: RequestInit,
): Promise<T> {
  const cleanPath = path.split("?")[0];
  const entity = detectEntityFromPath(path);

  // Never enqueue offline edits to trip-mirrored personal ledger transactions.
  if (
    entity === "transactions" &&
    (method === "PUT" || method === "PATCH") &&
    /^\/api\/v1\/transactions\/[^/]+$/.test(cleanPath)
  ) {
    const txId = decodeURIComponent(cleanPath.split("/").pop() ?? "");
    if (txId && (await offlineEngine.isMirroredTransaction(txId))) {
      throw new Error(
        "Trip-mirrored transactions must be edited inside the trip",
      );
    }
  }

  const payload =
    typeof init.body === "string" ? JSON.parse(init.body) : undefined;

  // Validate transaction currency against target (or default) account currency before queuing offline.
  if (
    entity === "transactions" &&
    (method === "POST" || method === "PUT" || method === "PATCH") &&
    payload &&
    typeof payload === "object"
  ) {
    const pObj = payload as Record<string, unknown>;
    const cachedAccounts =
      (await offlineEngine.getReadCache<
        {
          id?: string;
          currency?: string;
          is_default?: boolean;
          is_archived?: boolean;
        }[]
      >("/api/v1/accounts?include_archived=true")) ??
      (await offlineEngine.getReadCache<
        {
          id?: string;
          currency?: string;
          is_default?: boolean;
          is_archived?: boolean;
        }[]
      >("/api/v1/accounts"));
    if (Array.isArray(cachedAccounts) && cachedAccounts.length > 0) {
      const requestedAccId =
        typeof pObj.account_id === "string" && pObj.account_id.trim()
          ? pObj.account_id.trim()
          : undefined;
      const targetAcc = requestedAccId
        ? cachedAccounts.find((a) => a.id === requestedAccId)
        : (cachedAccounts.find((a) => a.is_default && !a.is_archived) ??
          cachedAccounts[0]);
      const txCurr =
        typeof pObj.currency === "string" && pObj.currency.trim()
          ? pObj.currency.trim().toUpperCase()
          : "";
      if (
        targetAcc?.currency &&
        txCurr &&
        txCurr !== targetAcc.currency.toUpperCase()
      ) {
        const msg = "currency must match account currency";
        offlineEngine.showToast(msg);
        throw new Error(msg);
      }

      // Defensively block editing account_id on already-synced transactions if currency differs.
      if (
        (method === "PUT" || method === "PATCH") &&
        /^\/api\/v1\/transactions\/[^/]+$/.test(cleanPath) &&
        requestedAccId
      ) {
        const txId = decodeURIComponent(cleanPath.split("/").pop() ?? "");
        const refCurrency = cachedAccounts.find((a) => a.is_default)?.currency;
        if (
          txId &&
          !isTempId(txId) &&
          targetAcc?.currency &&
          refCurrency &&
          targetAcc.currency.toUpperCase() !== refCurrency.toUpperCase()
        ) {
          throw new Error(
            "Target account currency does not match personal base currency",
          );
        }
      }
    }
  }

  const op = detectQueueOp(method, path, entity, payload);
  const isActionWithoutTempId =
    op === "skip_recurring" ||
    op === "snooze_recurring" ||
    op === "confirm_recurring" ||
    op === "accept_trip_invite" ||
    op === "decline_trip_invite" ||
    op === "set_default_account";
  const tempId =
    method === "POST" && !isActionWithoutTempId
      ? offlineEngine.nextTempId()
      : undefined;
  const { result, record } = buildOptimisticResult<T>(
    op,
    method,
    path,
    payload,
    tempId,
  );
  await offlineEngine.enqueueWrite({
    op,
    method,
    path,
    payload,
    entity,
    tempId,
    optimisticRecord: record,
  });
  return result;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase() as
    | "GET"
    | "POST"
    | "PUT"
    | "PATCH"
    | "DELETE";
  const cacheKey = normalizeCacheKey(path);

  // Offline GET: serve directly from per-query local cache (skips server & lazy recurring materialization).
  if (method === "GET" && !networkOnline) {
    const cached = await offlineEngine.getReadCache<T>(cacheKey);
    if (cached !== null) return cached;
    throw new Error("Offline — no cached data available yet");
  }

  // Offline write: enqueue to cc_offline_queue with optimistic local cache update.
  if (method !== "GET" && !networkOnline) {
    return enqueueOfflineWrite<T>(method, path, init);
  }

  try {
    const res = await rawExecute(path, init);
    if (res.status >= 200 && res.status < 300) {
      if (method === "GET") {
        await offlineEngine.saveReadCache(cacheKey, res.data);
      }
      return res.data as T;
    }
    throw new ApiHttpError(
      res.status,
      res.error ?? `Request failed (${res.status})`,
    );
  } catch (err) {
    if (isLikelyNetworkError(err)) {
      if (method === "GET") {
        const cached = await offlineEngine.getReadCache<T>(cacheKey);
        if (cached !== null) return cached;
      } else {
        return enqueueOfflineWrite<T>(method, path, init);
      }
    }
    throw err;
  }
}
