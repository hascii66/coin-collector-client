import {
  apiRequest,
  clearOfflineData,
  initOfflineQueue,
  setApiNetworkOnline,
} from "../apiClient";

const mockGetSession = jest.fn();
const mockRefreshSession = jest.fn();
const mockSignOut = jest.fn();

jest.mock("../supabase", () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
      refreshSession: (...args: unknown[]) => mockRefreshSession(...args),
      signOut: (...args: unknown[]) => mockSignOut(...args),
    },
  },
}));

describe("apiClient JWT refresh & 401 recovery", () => {
  const originalFetch = global.fetch;

  beforeEach(async () => {
    jest.clearAllMocks();
    setApiNetworkOnline(true);
    await initOfflineQueue();
    await clearOfflineData();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it("proactively refreshes when session expires within 30s", async () => {
    const soon = Math.floor(Date.now() / 1000) + 10;
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: "expiring-jwt", expires_at: soon } },
    });
    mockRefreshSession.mockResolvedValue({
      data: { session: { access_token: "fresh-jwt", expires_at: soon + 3600 } },
      error: null,
    });

    const seenAuthHeaders: string[] = [];
    global.fetch = jest.fn(async (_url, init) => {
      seenAuthHeaders.push(
        String((init?.headers as Record<string, string>)?.Authorization),
      );
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ok: true }),
      };
    }) as unknown as typeof fetch;

    const res = await apiRequest<{ ok: boolean }>("/api/v1/auth/me");
    expect(res).toEqual({ ok: true });
    expect(mockRefreshSession).toHaveBeenCalledTimes(1);
    expect(seenAuthHeaders).toEqual(["Bearer fresh-jwt"]);
  });

  it("retries once with refreshed JWT on 401 and dedupes concurrent refreshes (single-flight)", async () => {
    const future = Math.floor(Date.now() / 1000) + 600;
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: "stale-jwt", expires_at: future } },
    });

    let resolveRefresh!: (val: unknown) => void;
    mockRefreshSession.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
    );

    global.fetch = jest.fn(async (_url, init) => {
      const auth = (init?.headers as Record<string, string>)?.Authorization;
      if (auth === "Bearer stale-jwt") {
        return {
          ok: false,
          status: 401,
          text: async () =>
            JSON.stringify({ error: "invalid or expired token" }),
        };
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ refreshed: true }),
      };
    }) as unknown as typeof fetch;

    const p1 = apiRequest<{ refreshed: boolean }>("/api/v1/trips");
    const p2 = apiRequest<{ refreshed: boolean }>("/api/v1/categories");

    await new Promise((r) => setTimeout(r, 0));
    expect(mockRefreshSession).toHaveBeenCalledTimes(1);

    resolveRefresh({
      data: { session: { access_token: "new-jwt", expires_at: future + 3600 } },
      error: null,
    });

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toEqual({ refreshed: true });
    expect(r2).toEqual({ refreshed: true });
    expect(mockRefreshSession).toHaveBeenCalledTimes(1);
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it("signs out locally when refresh fails with permanent 4xx error", async () => {
    const future = Math.floor(Date.now() / 1000) + 600;
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: "stale-jwt", expires_at: future } },
    });
    mockRefreshSession.mockResolvedValue({
      data: { session: null },
      error: { status: 400, message: "Invalid Refresh Token" },
    });
    mockSignOut.mockResolvedValue({ error: null });

    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ error: "invalid or expired token" }),
    })) as unknown as typeof fetch;

    await expect(apiRequest("/api/v1/trips")).rejects.toThrow(
      /Session expired/i,
    );
    expect(mockSignOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("does not sign out locally on transient 5xx refresh error", async () => {
    const future = Math.floor(Date.now() / 1000) + 600;
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: "stale-jwt", expires_at: future } },
    });
    mockRefreshSession.mockResolvedValue({
      data: { session: null },
      error: { status: 503, message: "Service unavailable" },
    });

    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ error: "invalid or expired token" }),
    })) as unknown as typeof fetch;

    await expect(apiRequest("/api/v1/trips")).rejects.toThrow(
      /Session expired/i,
    );
    expect(mockSignOut).not.toHaveBeenCalled();
  });
});
