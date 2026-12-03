import { useCallback, useState } from 'react';
import { fetchExchangeRate } from '../services/fxService';

export interface FxRateHook {
  loading: boolean;
  error: string | null;
  lookup: (fromCurrency: string, toCurrency: string) => Promise<number | null>;
  clearError: () => void;
}

export function useFxRate(): FxRateHook {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = useCallback(async (fromCurrency: string, toCurrency: string): Promise<number | null> => {
    if (!fromCurrency || !toCurrency || fromCurrency === toCurrency) {
      setError(null);
      return 1;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchExchangeRate(fromCurrency, toCurrency);
      return res.rate;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Rate fetch failed');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { loading, error, lookup, clearError };
}
