import React from "react";
import { Platform } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { TransactionType } from "../types/transaction";

export type FeatherIconName = React.ComponentProps<typeof Feather>["name"];
export type CategoryIconName = FeatherIconName | "utensils" | "car";

export const CATEGORY_ICON_PRESETS: CategoryIconName[] = [
  "utensils",
  "coffee",
  "shopping-cart",
  "shopping-bag",
  "car",
  "navigation",
  "home",
  "zap",
  "heart",
  "film",
  "book-open",
  "briefcase",
  "trending-up",
  "gift",
  "credit-card",
  "phone",
  "user",
  "users",
  "tag",
];

const PRESET_SET = new Set<string>(CATEGORY_ICON_PRESETS);

const CUSTOM_SVG_PATHS: Record<"utensils" | "car", string[]> = {
  utensils: [
    "M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2",
    "M7 2v20",
    "M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7",
  ],
  car: [
    "M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2",
    "M5 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
    "M9 17h6",
    "M15 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
  ],
};

export function resolveCategoryIcon(
  icon: string | undefined,
  categoryName: string,
  type: TransactionType,
): CategoryIconName {
  const trimmed = (icon ?? "").trim();
  if (trimmed && PRESET_SET.has(trimmed)) {
    return trimmed as CategoryIconName;
  }
  const lower = categoryName.toLowerCase();
  if (/(coffee|cafe|tea|กาแฟ|ชา)/.test(lower)) return "coffee";
  if (
    /(food|dining|restaurant|lunch|dinner|breakfast|meal|eat|อาหาร|กิน|ข้าว)/.test(
      lower,
    )
  )
    return "utensils";
  if (/(grocer|market|ตลาด|ซุปเปอร์)/.test(lower)) return "shopping-cart";
  if (/(shop|ซื้อ|ช้อป)/.test(lower)) return "shopping-bag";
  if (/(rent|house|home|housing|บ้าน|หอ|เช่า)/.test(lower)) return "home";
  if (/(car|auto|vehicle|parking|fuel|gas|รถ|น้ำมัน|ที่จอด)/.test(lower))
    return "car";
  if (/(transit|transport|train|bus|taxi|เดินทาง)/.test(lower))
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
  if (name === "utensils" || name === "car") {
    const paths = CUSTOM_SVG_PATHS[name];
    // Use native DOM <svg> on Web to avoid react-native-svg WebShape crash on react-native-web 0.21.
    if (Platform.OS === "web") {
      return React.createElement(
        "svg",
        { width: size, height: size, viewBox: "0 0 24 24", fill: "none" },
        ...paths.map((d, i) =>
          React.createElement("path", {
            key: i,
            d,
            stroke: color,
            strokeWidth: 2,
            strokeLinecap: "round",
            strokeLinejoin: "round",
          }),
        ),
      );
    }
    const { default: Svg, Path } =
      require("react-native-svg") as typeof import("react-native-svg");
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {paths.map((d, i) => (
          <Path
            key={i}
            d={d}
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </Svg>
    );
  }
  return <Feather name={name} size={size} color={color} />;
}
