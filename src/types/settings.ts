export type ThemePreference = "system" | "light" | "dark";
export type AppLanguage = "en" | "th";

export interface AppSettings {
  currency: string;
  firstDayOfMonth: number; // 1..28
  theme: ThemePreference;
  language: AppLanguage;
}

export const DEFAULT_SETTINGS: AppSettings = {
  currency: "USD",
  firstDayOfMonth: 1,
  theme: "system",
  language: "en",
};

export const SUPPORTED_CURRENCIES = [
  "USD",
  "THB",
  "EUR",
  "GBP",
  "JPY",
  "SGD",
  "AUD",
  "CAD",
] as const;
