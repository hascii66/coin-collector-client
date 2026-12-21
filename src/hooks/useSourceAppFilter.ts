import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import type { SourceApp } from "../types/slip";

export const SOURCE_APP_FILTER_STORAGE_KEY = "cc_source_app_filter_v1";
export type SourceAppFilterValue = "all" | SourceApp;

const VALID_APPS = new Set<string>([
  "all",
  "grab",
  "lineman",
  "foodpanda",
  "shopee",
  "lazada",
  "other",
]);

function normalizeFilter(raw: string | null | undefined): SourceAppFilterValue {
  const key = (raw ?? "").trim().toLowerCase();
  return (VALID_APPS.has(key) ? key : "all") as SourceAppFilterValue;
}

async function readSourceAppFilter(): Promise<SourceAppFilterValue> {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      const v = window.localStorage.getItem(SOURCE_APP_FILTER_STORAGE_KEY);
      if (v) return normalizeFilter(v);
    } catch {
      // Fallback to AsyncStorage
    }
  }
  try {
    return normalizeFilter(
      await AsyncStorage.getItem(SOURCE_APP_FILTER_STORAGE_KEY),
    );
  } catch {
    return "all";
  }
}

async function writeSourceAppFilter(
  value: SourceAppFilterValue,
): Promise<void> {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      window.localStorage.setItem(SOURCE_APP_FILTER_STORAGE_KEY, value);
    } catch {
      // Ignore storage quota / blocked errors
    }
  }
  try {
    await AsyncStorage.setItem(SOURCE_APP_FILTER_STORAGE_KEY, value);
  } catch {
    // Ignore storage errors
  }
}

export interface SourceAppFilterViewModel {
  selectedSourceApp: SourceAppFilterValue;
  activeSourceApp: SourceApp | undefined;
  ready: boolean;
  setSelectedSourceApp: (app: SourceAppFilterValue) => void;
  resetFilter: () => void;
}

export function useSourceAppFilter(): SourceAppFilterViewModel {
  const [selectedSourceApp, setSelectedState] =
    useState<SourceAppFilterValue>("all");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void readSourceAppFilter().then((val) => {
      if (!cancelled) {
        setSelectedState(val);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setSelectedSourceApp = useCallback((app: SourceAppFilterValue) => {
    const next = normalizeFilter(app);
    setSelectedState(next);
    void writeSourceAppFilter(next);
  }, []);

  const resetFilter = useCallback(() => {
    setSelectedState("all");
    void writeSourceAppFilter("all");
  }, []);

  return {
    selectedSourceApp,
    activeSourceApp:
      selectedSourceApp === "all" ? undefined : selectedSourceApp,
    ready,
    setSelectedSourceApp,
    resetFilter,
  };
}
