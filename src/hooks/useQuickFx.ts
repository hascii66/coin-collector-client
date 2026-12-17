import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { ApiHttpError } from "../services/apiClient";
import { fxService, STATIC_FX_CURRENCIES } from "../services/fxService";
import type { FxConversion, FxCurrency } from "../types/fx";
import type { Translations } from "../utils/i18n";
import { useNetworkStatus } from "./useNetworkStatus";

export const QUICK_FX_LAST_PAIR_KEY = "cc_quick_fx_last_v1";
export const QUICK_FX_AMOUNTS = [100, 1000, 10000, 100000] as const;

interface StoredPair {
  from: string;
  to: string;
}

async function readLastPair(): Promise<StoredPair | null> {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      const raw = window.localStorage.getItem(QUICK_FX_LAST_PAIR_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<StoredPair>;
        if (p.from && p.to) return { from: p.from, to: p.to };
      }
    } catch {
      // Fallback to AsyncStorage
    }
  }
  try {
    const raw = await AsyncStorage.getItem(QUICK_FX_LAST_PAIR_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<StoredPair>;
      if (p.from && p.to) return { from: p.from, to: p.to };
    }
  } catch {
    // Ignore storage read failure
  }
  return null;
}

async function writeLastPair(pair: StoredPair): Promise<void> {
  const serialized = JSON.stringify(pair);
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      window.localStorage.setItem(QUICK_FX_LAST_PAIR_KEY, serialized);
    } catch {
      // Ignore write error
    }
  }
  try {
    await AsyncStorage.setItem(QUICK_FX_LAST_PAIR_KEY, serialized);
  } catch {
    // Ignore write error
  }
}

export interface UseQuickFxOptions {
  online?: boolean;
  debounceMs?: number;
  shortcutEnabled?: boolean;
}

export interface QuickFxViewModel {
  visible: boolean;
  open: () => void;
  openWithPrefill: (from: string, to: string, amount?: number) => void;
  close: () => void;
  fromCurrency: string;
  toCurrency: string;
  setFromCurrency: (code: string) => void;
  setToCurrency: (code: string) => void;
  swapCurrencies: () => void;
  useBaseCurrency: () => void;
  reverseCurrencies: () => void;
  amountText: string;
  setAmountText: (text: string) => void;
  setQuickAmount: (amount: number) => void;
  currencies: FxCurrency[];
  result: FxConversion | null;
  rateDate: string | null;
  source: string | null;
  stale: boolean;
  loading: boolean;
  error: string | null;
  copied: boolean;
  copyResult: (formattedText: string) => Promise<void>;
  retry: () => void;
}

export function useQuickFx(
  userBaseCurrency: string,
  t: Translations,
  options: UseQuickFxOptions = {},
): QuickFxViewModel {
  const netStatus = useNetworkStatus();
  const isOnline = options.online ?? netStatus.isOnline;
  const debounceMs = options.debounceMs ?? 300;
  const baseCur = (userBaseCurrency || "THB").trim().toUpperCase();

  const defaultTarget = baseCur === "USD" ? "JPY" : "USD";

  const [visible, setVisible] = useState(false);
  const [fromCurrency, setFromState] = useState(baseCur);
  const [toCurrency, setToState] = useState(defaultTarget);
  const [amountText, setAmountText] = useState("1000");
  const [currencies, setCurrencies] =
    useState<FxCurrency[]>(STATIC_FX_CURRENCIES);
  const [result, setResult] = useState<FxConversion | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const reqSeqRef = useRef(0);
  const prefillLockRef = useRef(false);

  // Restore last-used currency pair and fetch supported currencies once.
  useEffect(() => {
    let active = true;
    void readLastPair().then((saved) => {
      if (!active || prefillLockRef.current || !saved) return;
      setFromState(saved.from.toUpperCase());
      setToState(saved.to.toUpperCase());
    });
    void fxService.listCurrencies().then((list) => {
      if (active && list.length > 0) setCurrencies(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const persistPair = useCallback((from: string, to: string) => {
    void writeLastPair({ from, to });
  }, []);

  const setFromCurrency = useCallback(
    (code: string) => {
      const next = code.trim().toUpperCase();
      setFromState(next);
      persistPair(next, toCurrency);
    },
    [persistPair, toCurrency],
  );

  const setToCurrency = useCallback(
    (code: string) => {
      const next = code.trim().toUpperCase();
      setToState(next);
      persistPair(fromCurrency, next);
    },
    [fromCurrency, persistPair],
  );

  const swapCurrencies = useCallback(() => {
    setFromState(toCurrency);
    setToState(fromCurrency);
    persistPair(toCurrency, fromCurrency);
  }, [fromCurrency, persistPair, toCurrency]);

  const useBaseCurrency = useCallback(() => {
    if (toCurrency === baseCur) return;
    if (fromCurrency === baseCur) {
      setFromState(toCurrency);
      setToState(baseCur);
      persistPair(toCurrency, baseCur);
      return;
    }
    setToState(baseCur);
    persistPair(fromCurrency, baseCur);
  }, [baseCur, fromCurrency, persistPair, toCurrency]);

  const setQuickAmount = useCallback((amt: number) => {
    setAmountText(String(amt));
  }, []);

  const open = useCallback(() => {
    setError(null);
    setCopied(false);
    setVisible(true);
  }, []);

  const openWithPrefill = useCallback(
    (from: string, to: string, amount?: number) => {
      prefillLockRef.current = true;
      const f = (from || baseCur).trim().toUpperCase();
      const target = (to || baseCur).trim().toUpperCase();
      setFromState(f);
      setToState(target);
      if (typeof amount === "number" && Number.isFinite(amount) && amount > 0) {
        setAmountText(String(amount));
      }
      persistPair(f, target);
      setError(null);
      setCopied(false);
      setVisible(true);
    },
    [baseCur, persistPair],
  );

  const close = useCallback(() => {
    setVisible(false);
  }, []);

  const copyResult = useCallback(async (formattedText: string) => {
    if (!formattedText) return;
    await fxService.copyText(formattedText);
    setCopied(true);
  }, []);

  const retry = useCallback(() => {
    setRefreshTick((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!options.shortcutEnabled) return;
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [options.shortcutEnabled, open]);

  // Debounced conversion with offline cached fallback.
  useEffect(() => {
    if (!visible) return;
    const parsed = Number(amountText);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setResult(null);
      setError(null);
      setLoading(false);
      return;
    }

    const seq = ++reqSeqRef.current;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);

      if (!isOnline) {
        const cached = await fxService.getCachedConversion(
          fromCurrency,
          toCurrency,
          parsed,
        );
        if (seq !== reqSeqRef.current) return;
        if (cached) {
          setResult(cached);
          setError(null);
        } else {
          setResult(null);
          setError(t.rateUnavailableRetry);
        }
        setLoading(false);
        return;
      }

      try {
        const res = await fxService.convert(fromCurrency, toCurrency, parsed);
        if (seq !== reqSeqRef.current) return;
        setResult(res);
        setError(null);
      } catch (e) {
        if (seq !== reqSeqRef.current) return;
        if (e instanceof ApiHttpError && e.status === 400) {
          setResult(null);
          setError(t.currencyNotSupported);
        } else {
          const cached = await fxService.getCachedConversion(
            fromCurrency,
            toCurrency,
            parsed,
          );
          if (seq !== reqSeqRef.current) return;
          if (cached) {
            setResult(cached);
            setError(null);
          } else {
            setResult(null);
            setError(t.rateUnavailableRetry);
          }
        }
      } finally {
        if (seq === reqSeqRef.current) {
          setLoading(false);
        }
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [
    visible,
    amountText,
    fromCurrency,
    toCurrency,
    isOnline,
    debounceMs,
    refreshTick,
    t,
  ]);

  return {
    visible,
    open,
    openWithPrefill,
    close,
    fromCurrency,
    toCurrency,
    setFromCurrency,
    setToCurrency,
    swapCurrencies,
    useBaseCurrency,
    reverseCurrencies: swapCurrencies,
    amountText,
    setAmountText,
    setQuickAmount,
    currencies,
    result,
    rateDate: result?.rate_date ?? null,
    source: result?.source ?? null,
    stale: Boolean(result?.stale),
    loading,
    error,
    copied,
    copyResult,
    retry,
  };
}
