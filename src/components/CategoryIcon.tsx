import React from "react";
import Feather from "@expo/vector-icons/Feather";
import type { TransactionType } from "../types/transaction";

export type FeatherIconName = React.ComponentProps<typeof Feather>["name"];

export const CATEGORY_ICON_PRESETS: FeatherIconName[] = [
  "user",
  "users",
  "shopping-cart",
  "shopping-bag",
  "coffee",
  "home",
  "phone",
  "navigation",
  "briefcase",
  "zap",
  "heart",
  "film",
  "book-open",
  "gift",
  "credit-card",
  "trending-up",
  "gift",
  "tag",
];

const PRESET_SET = new Set<string>(CATEGORY_ICON_PRESETS);

export function resolveCategoryIcon(
  icon: string | undefined,
  categoryName: string,
  type: TransactionType,
): FeatherIconName {
  const trimmed = (icon ?? "").trim();
  if (trimmed && PRESET_SET.has(trimmed)) {
    return trimmed as FeatherIconName;
  }
  const lower = categoryName.toLowerCase();
  if (/(food|coffee|cafe|dining|lunch|dinner|อาหาร|กาแฟ|กิน)/.test(lower))
    return "coffee";
  if (/(grocer|shop|market|ซื้อ|ตลาด|ช้อป)/.test(lower)) return "shopping-bag";
  if (/(rent|house|home|housing|บ้าน|หอ|เช่า)/.test(lower)) return "home";
  if (/(transit|train|bus|taxi|fuel|gas|เดินทาง|รถ|น้ำมัน)/.test(lower))
    return "navigation";
  if (/(salary|pay|wage|freelance|bonus|เงินเดือน|โบนัส|รายได้)/.test(lower))
    return "briefcase";
  if (/(bill|util|electric|water|internet|ไฟ|น้ำ|เน็ต)/.test(lower))
    return "zap";
  if (/(health|med|doctor|gym|สุขภาพ|ยา|หมอ)/.test(lower)) return "heart";
  if (/(invest|stock|dividend|ลงทุน|หุ้น)/.test(lower)) return "trending-up";
  return type === "income" ? "arrow-down-left" : "tag";
}

interface CategoryIconProps {
  icon?: string;
  categoryName: string;
  type: TransactionType;
  size?: number;
  color: string;
}

export function CategoryIcon({
  icon,
  categoryName,
  type,
  size = 18,
  color,
}: CategoryIconProps) {
  const name = resolveCategoryIcon(icon, categoryName, type);
  return <Feather name={name} size={size} color={color} />;
}
