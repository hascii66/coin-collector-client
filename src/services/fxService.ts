export interface FxRateResult {
  rate: number;
  source: "open.er-api.com" | "frankfurter.app" | "cache";
}

const rateCache = new Map<string, { rate: number; dayKey: string }>();

function utcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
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

  // Primary free public FX API (no key required, ~1500 req/day soft limit)
  try {
    const res = await fetch(
      `https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`,
    );
    if (res.ok) {
      const data = (await res.json()) as { rates?: Record<string, number> };
      const rate = data.rates?.[to];
      if (typeof rate === "number" && Number.isFinite(rate) && rate > 0) {
        rateCache.set(key, { rate, dayKey: today });
        return { rate, source: "open.er-api.com" };
      }
    }
  } catch {
    // Fall through to secondary provider
  }

  // Fallback free public FX API (ECB rates)
  const res2 = await fetch(
    `https://api.frankfurter.app/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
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
  return { rate: rate2, source: "frankfurter.app" };
}

/**
 * Converts a trip base-currency amount into the user's chosen display currency.
 * Returns baseAmount unchanged when currencies match or rate is invalid.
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
