import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import type { SlipConsentState } from "../types/slip";

export const SLIP_CONSENT_STORAGE_KEY = "cc_slip_ai_consent_v1";
export const SLIP_RATE_LIMIT_STORAGE_KEY = "cc_slip_rate_limit_v1";
// Bumped to 2 when notice expanded from personal-only to cover both personal and shared trips.
export const SLIP_CONSENT_VERSION = 2;

interface StoredSlipConsent {
  state: "accepted" | "declined";
  version: number;
  updatedAt: string;
}

function parseStoredConsent(raw: string | null): SlipConsentState {
  if (!raw) return "unset";
  try {
    const parsed = JSON.parse(raw) as Partial<StoredSlipConsent>;
    if (parsed.version !== SLIP_CONSENT_VERSION) {
      return "unset";
    }
    if (parsed.state === "accepted" || parsed.state === "declined") {
      return parsed.state;
    }
  } catch {
    return "unset";
  }
  return "unset";
}

export const slipConsentService = {
  async getConsent(): Promise<SlipConsentState> {
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      window.localStorage
    ) {
      try {
        const raw = window.localStorage.getItem(SLIP_CONSENT_STORAGE_KEY);
        if (raw !== null) {
          return parseStoredConsent(raw);
        }
      } catch {
        // Fallback to AsyncStorage
      }
    }
    try {
      const raw = await AsyncStorage.getItem(SLIP_CONSENT_STORAGE_KEY);
      return parseStoredConsent(raw);
    } catch {
      return "unset";
    }
  },

  async setConsent(value: "accepted" | "declined"): Promise<void> {
    const payload: StoredSlipConsent = {
      state: value,
      version: SLIP_CONSENT_VERSION,
      updatedAt: new Date().toISOString(),
    };
    const serialized = JSON.stringify(payload);
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      window.localStorage
    ) {
      try {
        window.localStorage.setItem(SLIP_CONSENT_STORAGE_KEY, serialized);
      } catch {
        // Ignore storage write errors
      }
    }
    try {
      await AsyncStorage.setItem(SLIP_CONSENT_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage write errors
    }
  },

  async clearConsent(): Promise<void> {
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      window.localStorage
    ) {
      try {
        window.localStorage.removeItem(SLIP_CONSENT_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    try {
      await AsyncStorage.removeItem(SLIP_CONSENT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  },

  async getRateLimitUntil(userId = "default"): Promise<number | null> {
    const key = userId.trim() || "default";
    let raw: string | null = null;
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      window.localStorage
    ) {
      try {
        raw = window.localStorage.getItem(SLIP_RATE_LIMIT_STORAGE_KEY);
      } catch {
        raw = null;
      }
    }
    if (raw === null) {
      try {
        raw = await AsyncStorage.getItem(SLIP_RATE_LIMIT_STORAGE_KEY);
      } catch {
        raw = null;
      }
    }
    if (!raw) return null;
    try {
      const map = JSON.parse(raw) as Record<string, number>;
      const until = map?.[key];
      if (typeof until === "number" && Number.isFinite(until) && until > Date.now()) {
        return until;
      }
      return null;
    } catch {
      return null;
    }
  },

  async setRateLimitUntil(untilMs: number, userId = "default"): Promise<void> {
    const key = userId.trim() || "default";
    let existing: Record<string, number> = {};
    try {
      const raw =
        Platform.OS === "web" &&
        typeof window !== "undefined" &&
        window.localStorage
          ? window.localStorage.getItem(SLIP_RATE_LIMIT_STORAGE_KEY)
          : await AsyncStorage.getItem(SLIP_RATE_LIMIT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, number>;
        if (parsed && typeof parsed === "object") existing = parsed;
      }
    } catch {
      existing = {};
    }
    existing[key] = untilMs;
    const serialized = JSON.stringify(existing);
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      window.localStorage
    ) {
      try {
        window.localStorage.setItem(SLIP_RATE_LIMIT_STORAGE_KEY, serialized);
      } catch {
        // Ignore storage write errors
      }
    }
    try {
      await AsyncStorage.setItem(SLIP_RATE_LIMIT_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage write errors
    }
  },

  async clearRateLimitUntil(userId = "default"): Promise<void> {
    const key = userId.trim() || "default";
    let existing: Record<string, number> = {};
    try {
      const raw =
        Platform.OS === "web" &&
        typeof window !== "undefined" &&
        window.localStorage
          ? window.localStorage.getItem(SLIP_RATE_LIMIT_STORAGE_KEY)
          : await AsyncStorage.getItem(SLIP_RATE_LIMIT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, number>;
        if (parsed && typeof parsed === "object") existing = parsed;
      }
    } catch {
      existing = {};
    }
    delete existing[key];
    const serialized = JSON.stringify(existing);
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      window.localStorage
    ) {
      try {
        window.localStorage.setItem(SLIP_RATE_LIMIT_STORAGE_KEY, serialized);
      } catch {
        // Ignore
      }
    }
    try {
      await AsyncStorage.setItem(SLIP_RATE_LIMIT_STORAGE_KEY, serialized);
    } catch {
      // Ignore
    }
  },
};
