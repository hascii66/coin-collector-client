import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { convertBaseToDisplay, fetchExchangeRate } from "../services/fxService";
import { tripService } from "../services/tripService";

const FX_STORAGE_PREFIX = "cc_trip_fx_v1:";

export function buildFxCacheKey(
  fromCurrency: string,
  toCurrency: string,
  dayKey: string,
): string {
  return `${fromCurrency.trim().toUpperCase()}:${toCurrency.trim().toUpperCase()}:${dayKey}`;
}

export interface DisplayCurrencyViewModel {
  displayCurrency: string;
  setDisplayCurrency: (currency: string) => void;
  rate: number;
  loading: boolean;
  error: string | null;
  getRate: (fromCurrency: string, toCurrency: string) => Promise<number>;
  convertBase: (baseAmount: number) => number;
}

export function useDisplayCurrency(
  tripId: string | null,
  tripBaseCurrency = "THB",
  initialDisplayCurrency = tripBaseCurrency,
): DisplayCurrencyViewModel {
  const [displayCurrency, setDisplayCurrency] = useState(
    initialDisplayCurrency || tripBaseCurrency,
  );
  const [rate, setRate] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDisplayCurrency(initialDisplayCurrency || tripBaseCurrency);
  }, [tripBaseCurrency, initialDisplayCurrency]);

  const getRate = useCallback(
    async (fromCurrency: string, toCurrency: string): Promise<number> => {
      const from = fromCurrency.trim().toUpperCase();
      const to = toCurrency.trim().toUpperCase();
      if (!from || !to || from === to) return 1;

      const dayKey = new Date().toISOString().slice(0, 10);
      const storageKey = FX_STORAGE_PREFIX + buildFxCacheKey(from, to, dayKey);

      try {
        const cachedRaw = await AsyncStorage.getItem(storageKey);
        if (cachedRaw) {
          const parsed = Number(cachedRaw);
          if (Number.isFinite(parsed) && parsed > 0) return parsed;
        }
      } catch {
        // Ignore storage read errors and fetch live rate.
      }

      if (tripId) {
        try {
          const res = await tripService.getFxRate(tripId, from, to);
          if (Number.isFinite(res.rate) && res.rate > 0) {
            void AsyncStorage.setItem(storageKey, String(res.rate)).catch(
              () => {},
            );
            return res.rate;
          }
        } catch {
          // Fall back to direct fxService when trip proxy is unavailable.
        }
      }

      const fallback = await fetchExchangeRate(from, to);
      void AsyncStorage.setItem(storageKey, String(fallback.rate)).catch(
        () => {},
      );
      return fallback.rate;
    },
    [tripId],
  );

  useEffect(() => {
    const base = tripBaseCurrency.trim().toUpperCase();
    const disp = displayCurrency.trim().toUpperCase();
    if (!base || !disp || base === disp) {
      setRate(1);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    void getRate(base, disp)
      .then((r) => {
        if (!cancelled) setRate(r);
      })
      .catch((e) => {
        if (!cancelled) {
          setRate(1);
          setError(e instanceof Error ? e.message : "FX lookup failed");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tripBaseCurrency, displayCurrency, getRate]);

  const convertBase = useCallback(
    (baseAmount: number) =>
      convertBaseToDisplay(baseAmount, tripBaseCurrency, displayCurrency, rate),
    [tripBaseCurrency, displayCurrency, rate],
  );

  return {
    displayCurrency,
    setDisplayCurrency,
    rate,
    loading,
    error,
    getRate,
    convertBase,
  };
}
