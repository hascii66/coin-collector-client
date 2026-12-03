import type { TransactionType } from "../types/transaction";

export const CATEGORY_COLOR_PRESETS: string[] = [
  "#D97706", // Amber — Food & Dining
  "#059669", // Emerald — Groceries
  "#2563EB", // Royal Blue — Transport
  "#E11D48", // Rose — Bills & Utilities
  "#7C3AED", // Violet — Shopping
  "#0D9488", // Teal — Housing
  "#DC2626", // Crimson — Health
  "#EA580C", // Orange — Entertainment
  "#157347", // Forest — Salary
  "#0891B2", // Cyan — Freelance
  "#DB2777", // Magenta — Gift
  "#4F46E5", // Indigo — Education / Other
];

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

const ICON_DEFAULT_COLORS: Record<string, string> = {
  utensils: "#D97706",
  coffee: "#D97706",
  "shopping-cart": "#059669",
  navigation: "#2563EB",
  zap: "#E11D48",
  "shopping-bag": "#7C3AED",
  home: "#0D9488",
  heart: "#DC2626",
  film: "#EA580C",
  briefcase: "#157347",
  "trending-up": "#0891B2",
  gift: "#DB2777",
  "book-open": "#4F46E5",
  "credit-card": "#0D9488",
  phone: "#2563EB",
  user: "#0891B2",
  users: "#7C3AED",
};

export function isValidHexColor(value: string | undefined): boolean {
  return typeof value === "string" && HEX_RE.test(value.trim());
}

// Resolves category color preferring DB-stored hex color first so database edits take effect immediately.
export function resolveCategoryColor(
  dbColor: string | undefined,
  icon: string | undefined,
  categoryName: string,
  type: TransactionType,
): string {
  if (isValidHexColor(dbColor)) {
    return dbColor!.trim().toUpperCase();
  }
  const iconKey = (icon ?? "").trim();
  if (iconKey && ICON_DEFAULT_COLORS[iconKey]) {
    return ICON_DEFAULT_COLORS[iconKey];
  }
  const lower = categoryName.toLowerCase();
  if (/(food|coffee|cafe|dining|lunch|dinner|อาหาร|กาแฟ|กิน)/.test(lower))
    return "#D97706";
  if (/(grocer|market|ตลาด|ซุปเปอร์)/.test(lower)) return "#059669";
  if (
    /(transit|transport|train|bus|taxi|fuel|gas|เดินทาง|รถ|น้ำมัน)/.test(lower)
  )
    return "#2563EB";
  if (/(bill|util|electric|water|internet|ไฟ|น้ำ|เน็ต)/.test(lower))
    return "#E11D48";
  if (/(shop|ซื้อ|ช้อป)/.test(lower)) return "#7C3AED";
  if (/(rent|house|home|housing|บ้าน|หอ|เช่า)/.test(lower)) return "#0D9488";
  if (/(health|med|doctor|gym|สุขภาพ|ยา|หมอ)/.test(lower)) return "#DC2626";
  if (/(film|movie|game|entertain|บันเทิง|หนัง)/.test(lower)) return "#EA580C";
  if (/(salary|pay|wage|เงินเดือน)/.test(lower)) return "#157347";
  if (/(freelance|invest|bonus|รายได้|ลงทุน|โบนัส)/.test(lower))
    return "#0891B2";
  if (/(gift|ของขวัญ)/.test(lower)) return "#DB2777";
  return type === "income" ? "#157347" : "#1B7A82";
}

// Returns soft translucent background + high-contrast icon foreground for light or dark surfaces.
export function categoryTintPair(
  hex: string,
  mode: "light" | "dark",
): { bg: string; fg: string } {
  const clean = isValidHexColor(hex) ? hex.trim().toUpperCase() : "#1B7A82";
  return {
    bg: mode === "dark" ? `${clean}2B` : `${clean}1A`,
    fg: clean,
  };
}
