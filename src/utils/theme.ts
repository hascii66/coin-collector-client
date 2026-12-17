import type { ThemePreference } from "../types/settings";

export interface ThemePalette {
  mode: "light" | "dark";
  ground: string;
  card: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  action: string;
  actionText: string;
  actionInk: string;
  actionSoft: string;
  lucky: string;
  luckyText: string;
  luckyInk: string;
  luckySoft: string;
  income: string;
  incomeSoft: string;
  expense: string;
  expenseSoft: string;
  warning: string;
  warningBg: string;
  warningText: string;
  backdrop: string;
  skeleton: string;
}

export const LIGHT_THEME: ThemePalette = {
  mode: "light",
  ground: "#F5F5F7",
  card: "#FFFFFF",
  surface: "#ECECEF",
  surfaceMuted: "#E2E2E7",
  border: "#E0E0E5",
  borderStrong: "#C8C8D0",
  text: "#111113",
  textSecondary: "#52525B",
  textMuted: "#71717A",
  action: "#85CCD1",
  actionText: "#0D2426",
  actionInk: "#1B7A82",
  actionSoft: "#E6F5F6",
  lucky: "#9E1B32",
  luckyText: "#FFFFFF",
  luckyInk: "#9E1B32",
  luckySoft: "#F9E8EC",
  income: "#157347",
  incomeSoft: "#E8F5EE",
  expense: "#C02E2E",
  expenseSoft: "#FDECEC",
  warning: "#D97706",
  warningBg: "#FEF3C7",
  warningText: "#78350F",
  backdrop: "rgba(0, 0, 0, 0.45)",
  skeleton: "#E4E4E7",
};

export const DARK_THEME: ThemePalette = {
  mode: "dark",
  ground: "#0E0E10",
  card: "#18181B",
  surface: "#232327",
  surfaceMuted: "#2D2D33",
  border: "#2C2C32",
  borderStrong: "#3F3F46",
  text: "#F4F4F5",
  textSecondary: "#A1A1AA",
  textMuted: "#7E7E87",
  action: "#85CCD1",
  actionText: "#0B1A1C",
  actionInk: "#85CCD1",
  actionSoft: "#162B2E",
  lucky: "#D9465F",
  luckyText: "#FFFFFF",
  luckyInk: "#F06A80",
  luckySoft: "#33171F",
  income: "#3FD088",
  incomeSoft: "#192920",
  expense: "#F87171",
  expenseSoft: "#2D1B1B",
  warning: "#FBBF24",
  warningBg: "#332814",
  warningText: "#FDE68A",
  backdrop: "rgba(0, 0, 0, 0.68)",
  skeleton: "#27272A",
};

export function resolveTheme(
  preference: ThemePreference,
  systemScheme: "light" | "dark" | null | undefined,
): ThemePalette {
  if (preference === "dark") return DARK_THEME;
  if (preference === "light") return LIGHT_THEME;
  return systemScheme === "dark" ? DARK_THEME : LIGHT_THEME;
}

const IS_WEB = typeof window !== "undefined" && typeof document !== "undefined";

export const pressFeedback = (pressed: boolean) => ({
  opacity: pressed ? 0.8 : 1,
  transform: [{ scale: pressed ? 0.94 : 1 }],
  ...(IS_WEB
    ? ({
        transitionProperty: "transform, opacity, background-color, border-color",
        transitionDuration: "160ms",
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
      } as const)
    : null),
});
