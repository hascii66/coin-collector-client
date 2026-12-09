import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

export const ACCOUNT_FILTER_STORAGE_KEY = "cc_account_filter_v1";

async function readFilter(): Promise<string> {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      const v = window.localStorage.getItem(ACCOUNT_FILTER_STORAGE_KEY);
      if (v) return v;
    } catch {
      // Fallback to AsyncStorage
    }
  }
  try {
    return (await AsyncStorage.getItem(ACCOUNT_FILTER_STORAGE_KEY)) || "all";
  } catch {
    return "all";
  }
}

async function writeFilter(value: string): Promise<void> {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      window.localStorage.setItem(ACCOUNT_FILTER_STORAGE_KEY, value);
    } catch {
      // Ignore storage quota / blocked errors
    }
  }
  try {
    await AsyncStorage.setItem(ACCOUNT_FILTER_STORAGE_KEY, value);
  } catch {
    // Ignore storage errors
  }
}

export interface AccountFilterViewModel {
  selectedAccountId: string;
  activeAccountId: string | undefined;
  ready: boolean;
  setSelectedAccountId: (accountId: string | "all") => void;
  resetFilter: () => void;
}

export function useAccountFilter(): AccountFilterViewModel {
  const [selectedAccountId, setSelectedState] = useState<string>("all");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void readFilter().then((val) => {
      if (!cancelled) {
        setSelectedState(val || "all");
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setSelectedAccountId = useCallback((accountId: string | "all") => {
    const next = accountId && accountId.trim() ? accountId.trim() : "all";
    setSelectedState(next);
    void writeFilter(next);
  }, []);

  const resetFilter = useCallback(() => {
    setSelectedState("all");
    void writeFilter("all");
  }, []);

  return {
    selectedAccountId,
    activeAccountId:
      selectedAccountId === "all" ? undefined : selectedAccountId,
    ready,
    setSelectedAccountId,
    resetFilter,
  };
}
