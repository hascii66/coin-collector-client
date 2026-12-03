import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform, Share } from "react-native";
import {
  DEFAULT_SETTINGS,
  type AppLanguage,
  type AppSettings,
  type ThemePreference,
} from "../types/settings";

const SETTINGS_KEY = "coin_collector_settings_v1";

function parseTheme(v: unknown): ThemePreference {
  return v === "light" || v === "dark" || v === "system"
    ? v
    : DEFAULT_SETTINGS.theme;
}

function parseLanguage(v: unknown): AppLanguage {
  return v === "th" || v === "en" ? v : DEFAULT_SETTINGS.language;
}

export const settingsService = {
  async load(): Promise<AppSettings> {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    try {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      const firstDay = Number(parsed.firstDayOfMonth);
      return {
        currency:
          typeof parsed.currency === "string" && parsed.currency
            ? parsed.currency
            : DEFAULT_SETTINGS.currency,
        firstDayOfMonth:
          Number.isInteger(firstDay) && firstDay >= 1 && firstDay <= 28
            ? firstDay
            : DEFAULT_SETTINGS.firstDayOfMonth,
        theme: parseTheme(parsed.theme),
        language: parseLanguage(parsed.language),
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  async save(settings: AppSettings): Promise<AppSettings> {
    const sanitized: AppSettings = {
      currency: settings.currency || DEFAULT_SETTINGS.currency,
      firstDayOfMonth: Math.min(
        28,
        Math.max(1, Math.trunc(settings.firstDayOfMonth || 1)),
      ),
      theme: parseTheme(settings.theme),
      language: parseLanguage(settings.language),
    };
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(sanitized));
    return sanitized;
  },

  async exportTextFile(
    filename: string,
    mimeType: string,
    content: string,
  ): Promise<void> {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return;
    }
    await Share.share({ title: filename, message: content });
  },
};
