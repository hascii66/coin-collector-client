export type AuthVerificationStatus = "idle" | "verified" | "error";

export interface ParsedAuthCallback {
  status: AuthVerificationStatus;
  type: string;
  errorCode: string;
  errorDescription: string;
  hasTokens: boolean;
}

const VERIFIED_TYPES = new Set(["signup", "email", "email_change"]);

/** Parse Supabase auth callback parameters from both URL query string and hash fragment. */
export function parseAuthCallbackFromUrl(href: string): ParsedAuthCallback {
  if (!href) {
    return {
      status: "idle",
      type: "",
      errorCode: "",
      errorDescription: "",
      hasTokens: false,
    };
  }
  try {
    const parsed = new URL(href, "http://localhost");
    const searchParams = parsed.searchParams;
    const rawHash = parsed.hash.startsWith("#")
      ? parsed.hash.slice(1)
      : parsed.hash;
    const hashParams = new URLSearchParams(rawHash);

    const get = (key: string) =>
      (hashParams.get(key) ?? searchParams.get(key) ?? "").trim();

    const err = get("error");
    const errorCode = get("error_code");
    const errorDescription = get("error_description");
    const type = get("type").toLowerCase();
    const hasTokens = Boolean(
      get("access_token") || get("refresh_token") || get("code"),
    );

    if (err || errorCode || errorDescription) {
      return {
        status: "error",
        type,
        errorCode,
        errorDescription: errorDescription || err,
        hasTokens: false,
      };
    }

    if (VERIFIED_TYPES.has(type) || (hasTokens && type !== "recovery")) {
      return {
        status: "verified",
        type,
        errorCode: "",
        errorDescription: "",
        hasTokens,
      };
    }
  } catch {
    // Ignore malformed URLs safely.
  }
  return {
    status: "idle",
    type: "",
    errorCode: "",
    errorDescription: "",
    hasTokens: false,
  };
}

let capturedInitialCallback: ParsedAuthCallback | null = null;

/** Capture Supabase callback parameters synchronously before GoTrueClient clears window.location.hash. */
export function captureInitialAuthCallback(): ParsedAuthCallback {
  if (capturedInitialCallback) return capturedInitialCallback;
  if (typeof window === "undefined" || !window.location?.href) {
    capturedInitialCallback = parseAuthCallbackFromUrl("");
    return capturedInitialCallback;
  }
  const result = parseAuthCallbackFromUrl(window.location.href);
  capturedInitialCallback = result;

  // Strip processed auth/error params from the address bar so refreshes do not replay stale states.
  if (result.status !== "idle" && window.history?.replaceState) {
    try {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      window.history.replaceState({}, "", cleanUrl);
    } catch {
      // Ignore history errors in restricted contexts.
    }
  }
  return result;
}

export function consumeInitialAuthCallback(): ParsedAuthCallback {
  const cb = capturedInitialCallback ?? captureInitialAuthCallback();
  capturedInitialCallback = {
    status: "idle",
    type: "",
    errorCode: "",
    errorDescription: "",
    hasTokens: false,
  };
  return cb;
}

/** Build a canonical emailRedirectTo base URL matching Supabase Redirect URL allowlists. */
export function buildEmailRedirectTo(
  locationLike?: { origin?: string; pathname?: string } | null,
): string | undefined {
  const loc =
    locationLike ?? (typeof window !== "undefined" ? window.location : undefined);
  if (!loc?.origin) return undefined;
  let path = loc.pathname || "/";
  // Preserve trailing slash on GitHub Pages subpath (e.g. /coin-collector-client/) to avoid 301 drops.
  if (path !== "/" && !path.endsWith("/") && !/\.[a-z0-9]+$/i.test(path)) {
    path = `${path}/`;
  }
  return `${loc.origin}${path}`;
}
