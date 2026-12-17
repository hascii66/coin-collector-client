import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform, Share } from "react-native";
import type { FxConversion, FxCurrency } from "../types/fx";
import { apiRequest } from "./apiClient";

export interface FxRateResult {
  rate: number;
  source: "frankfurter.app" | "open.er-api.com" | "cache";
}

export const STATIC_FX_CURRENCIES: FxCurrency[] = [
  { code: "AUD", name: "Australian Dollar" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" },
  { code: "JPY", name: "Japanese Yen" },
  { code: "SGD", name: "Singapore Dollar" },
  { code: "THB", name: "Thai Baht" },
  { code: "USD", name: "US Dollar" },
];

export const QUICK_FX_CACHE_STORAGE_KEY = "cc_quick_fx_cache_v1";

interface CachedPairRate {
  rate: number;
  rate_date: string;
  source: string;
}

const rateCache = new Map<string, { rate: number; dayKey: string }>();

function utcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

async function readPersistentRates(): Promise<Record<string, CachedPairRate>> {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      const raw = window.localStorage.getItem(QUICK_FX_CACHE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return parsed as Record<string, CachedPairRate>;
        }
      }
    } catch {
      // Fallback to AsyncStorage
    }
  }
  try {
    const raw = await AsyncStorage.getItem(QUICK_FX_CACHE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, CachedPairRate>;
      }
    }
  } catch {
    // Ignore read errors
  }
  return {};
}

async function writePersistentRate(
  pairKey: string,
  entry: CachedPairRate,
): Promise<void> {
  const existing = await readPersistentRates();
  existing[pairKey] = entry;
  const serialized = JSON.stringify(existing);
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      window.localStorage.setItem(QUICK_FX_CACHE_STORAGE_KEY, serialized);
    } catch {
      // Ignore write errors
    }
  }
  try {
    await AsyncStorage.setItem(QUICK_FX_CACHE_STORAGE_KEY, serialized);
  } catch {
    // Ignore write errors
  }
}

export async function fetchExchangeRate(
  fromCurrency: string,
  toCurrency: string,
): Promise<FxRateResult> {
  const from = fromCurrency.trim().toUpperCase();
  const to = toCurrency.trim().toUpperCase();
  if (!from || !to || from === to) {
    return { rate: 1, source: "cache" };
  }

  const key = `${from}->${to}`;
  const today = utcDayKey();
  const cached = rateCache.get(key);
  if (cached && cached.dayKey === today) {
    return { rate: cached.rate, source: "cache" };
  }

  // Primary free public FX API (Frankfurter: no key, no quota, ECB daily rates)
  try {
    const res = await fetch(
      `https://api.frankfurter.app/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    );
    if (res.ok) {
      const data = (await res.json()) as { rates?: Record<string, number> };
      const rate = data.rates?.[to];
      if (typeof rate === "number" && Number.isFinite(rate) && rate > 0) {
        rateCache.set(key, { rate, dayKey: today });
        return { rate, source: "frankfurter.app" };
      }
    }
  } catch {
    // Fall through to open.er-api.com
  }

  // Fallback free public FX API
  const res2 = await fetch(
    `https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`,
  );
  if (!res2.ok) {
    throw new Error(`FX lookup failed (${res2.status})`);
  }
  const data2 = (await res2.json()) as { rates?: Record<string, number> };
  const rate2 = data2.rates?.[to];
  if (typeof rate2 !== "number" || !Number.isFinite(rate2) || rate2 <= 0) {
    throw new Error(`No exchange rate found for ${from} -> ${to}`);
  }
  rateCache.set(key, { rate: rate2, dayKey: today });
  return { rate: rate2, source: "open.er-api.com" };
}

/**
 * Shared rounding conversion used across transaction forms, trips, and Quick FX.
 */
export function convertBaseToDisplay(
  baseAmount: number,
  tripBaseCurrency: string,
  displayCurrency: string,
  rate: number,
): number {
  const from = tripBaseCurrency.trim().toUpperCase();
  const to = displayCurrency.trim().toUpperCase();
  if (!Number.isFinite(baseAmount)) return 0;
  if (!from || !to || from === to || !Number.isFinite(rate) || rate <= 0) {
    return Math.round(baseAmount * 100) / 100;
  }
  return Math.round(baseAmount * rate * 100) / 100;
}

export async function getCachedConversion(
  fromCurrency: string,
  toCurrency: string,
  amount: number,
): Promise<FxConversion | null> {
  const from = fromCurrency.trim().toUpperCase();
  const to = toCurrency.trim().toUpperCase();
  if (!from || !to) return null;
  if (from === to) {
    return {
      from,
      to,
      amount,
      rate: 1,
      converted: convertBaseToDisplay(amount, from, to, 1),
      rate_date: utcDayKey(),
      source: "identity",
      stale: false,
    };
  }
  const map = await readPersistentRates();
  const hit = map[`${from}->${to}`];
  if (!hit || !Number.isFinite(hit.rate) || hit.rate <= 0) {
    return null;
  }
  return {
    from,
    to,
    amount,
    rate: hit.rate,
    converted: convertBaseToDisplay(amount, from, to, hit.rate),
    rate_date: hit.rate_date,
    source: hit.source,
    stale: true,
  };
}

export async function convertCurrency(
  fromCurrency: string,
  toCurrency: string,
  amount: number,
): Promise<FxConversion> {
  const from = fromCurrency.trim().toUpperCase();
  const to = toCurrency.trim().toUpperCase();
  if (from && from === to) {
    return {
      from,
      to,
      amount,
      rate: 1,
      converted: convertBaseToDisplay(amount, from, to, 1),
      rate_date: utcDayKey(),
      source: "identity",
    };
  }
  const qs = `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&amount=${encodeURIComponent(String(amount))}`;
  const res = await apiRequest<FxConversion>(`/api/v1/fx/convert?${qs}`);
  if (res && res.rate > 0) {
    await writePersistentRate(`${from}->${to}`, {
      rate: res.rate,
      rate_date: res.rate_date,
      source: res.source,
    });
  }
  return res;
}

export async function listFxCurrencies(): Promise<FxCurrency[]> {
  try {
    const res = await apiRequest<{ currencies: FxCurrency[] }>(
      "/api/v1/fx/currencies",
    );
    if (Array.isArray(res?.currencies) && res.currencies.length > 0) {
      return res.currencies;
    }
  } catch {
    // Fall back to static app currencies when offline
  }
  return STATIC_FX_CURRENCIES;
}

export async function copyFxText(text: string): Promise<void> {
  if (
    Platform.OS === "web" &&
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    await navigator.clipboard.writeText(text);
    return;
  }
  await Share.share({ message: text });
}

export const fxService = {
  fetchExchangeRate,
  convertBaseToDisplay,
  convert: convertCurrency,
  getCachedConversion,
  listCurrencies: listFxCurrencies,
  copyText: copyFxText,
};
