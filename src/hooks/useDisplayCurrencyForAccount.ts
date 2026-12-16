import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import type { AccountDisplayMode } from "../types/account";

export const ACCOUNT_DISPLAY_STORAGE_KEY = "cc_account_display_v1";

type DisplayPrefsMap = Record<string, AccountDisplayMode>;

async function readPrefsMap(): Promise<DisplayPrefsMap> {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      const raw = window.localStorage.getItem(ACCOUNT_DISPLAY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed as DisplayPrefsMap;
      }
    } catch {
      // Fallback to AsyncStorage
    }
  }
  try {
    const raw = await AsyncStorage.getItem(ACCOUNT_DISPLAY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed as DisplayPrefsMap;
    }
  } catch {
    // Ignore storage read errors
  }
  return {};
}

async function writePrefsMap(map: DisplayPrefsMap): Promise<void> {
  const serialized = JSON.stringify(map);
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      window.localStorage.setItem(ACCOUNT_DISPLAY_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage write errors
    }
  }
  try {
    await AsyncStorage.setItem(ACCOUNT_DISPLAY_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage write errors
  }
}

export interface DisplayCurrencyForAccountState {
  displayMode: AccountDisplayMode;
  ready: boolean;
  setDisplayMode: (mode: AccountDisplayMode) => void;
  toggleDisplayMode: () => void;
}

export function useDisplayCurrencyForAccount(
  accountId: string | "all" | null | undefined,
): DisplayCurrencyForAccountState {
  const key = accountId && accountId !== "all" ? accountId : "all";
  const defaultMode: AccountDisplayMode = key === "all" ? "base" : "native";
  const [prefs, setPrefs] = useState<DisplayPrefsMap>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void readPrefsMap().then((loaded) => {
      if (!cancelled) {
        setPrefs(loaded);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const displayMode: AccountDisplayMode =
    key === "all" ? "base" : prefs[key] ?? defaultMode;

  const setDisplayMode = useCallback(
    (mode: AccountDisplayMode) => {
      if (key === "all") return;
      setPrefs((prev) => {
        const next = { ...prev, [key]: mode };
        void writePrefsMap(next);
        return next;
      });
    },
    [key],
  );

  const toggleDisplayMode = useCallback(() => {
    setDisplayMode(displayMode === "native" ? "base" : "native");
  }, [displayMode, setDisplayMode]);

  return {
    displayMode,
    ready,
    setDisplayMode,
    toggleDisplayMode,
  };
}
