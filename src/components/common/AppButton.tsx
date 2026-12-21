import React from "react";
import {
  StyleSheet,
  Text,
  type AccessibilityRole,
  type AccessibilityState,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { ThemePalette } from "../../utils/theme";
import { AnimatedPressable, usePressScale } from "./usePressScale";

export type AppButtonVariant =
  | "primary"
  | "lucky"
  | "soft"
  | "danger"
  | "dangerSoft"
  | "outline"
  | "ghost";

export type AppButtonSize = "sm" | "md" | "lg";

export interface AppButtonProps {
  label: string;
  onPress: () => void;
  theme: ThemePalette;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  icon?: React.ComponentProps<typeof Feather>["name"];
  iconNode?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

const SIZE_STYLES: Record<
  AppButtonSize,
  { pv: number; ph: number; radius: number; font: number; icon: number }
> = {
  sm: { pv: 6, ph: 11, radius: 9, font: 12, icon: 14 },
  md: { pv: 10, ph: 14, radius: 12, font: 13, icon: 15 },
  lg: { pv: 13, ph: 18, radius: 13, font: 15, icon: 17 },
};

export function AppButton({
  label,
  onPress,
  theme,
  variant = "primary",
  size = "md",
  icon,
  iconNode,
  disabled = false,
  loading = false,
  fullWidth = false,
  accessibilityLabel,
  accessibilityRole = "button",
  accessibilityState,
  style,
  labelStyle,
}: AppButtonProps) {
  const isDisabled = disabled || loading;
  const dims = SIZE_STYLES[size];
  const { pressed, scale, onPressIn, onPressOut } = usePressScale(
    isDisabled,
    0.94,
  );

  const palette = (() => {
    switch (variant) {
      case "primary":
        return {
          bg: theme.action,
          fg: theme.actionText,
          border: "transparent",
        };
      case "lucky":
        return { bg: theme.lucky, fg: theme.luckyText, border: "transparent" };
      case "soft":
        return {
          bg: theme.actionSoft,
          fg: theme.actionInk,
          border: "transparent",
        };
      case "danger":
        return { bg: theme.expense, fg: "#FFFFFF", border: "transparent" };
      case "dangerSoft":
        return {
          bg: theme.expenseSoft,
          fg: theme.expense,
          border: "transparent",
        };
      case "outline":
        return { bg: theme.card, fg: theme.text, border: theme.border };
      case "ghost":
        return {
          bg: "transparent",
          fg: theme.textSecondary,
          border: "transparent",
        };
    }
  })();

  return (
    <AnimatedPressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={accessibilityState}
      disabled={isDisabled}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[
        styles.base,
        {
          backgroundColor:
            pressed && !isDisabled
              ? variant === "outline"
                ? theme.actionSoft
                : variant === "ghost"
                  ? theme.surfaceMuted
                  : palette.bg
              : palette.bg,
          borderColor:
            pressed && !isDisabled && variant === "outline"
              ? theme.actionInk
              : palette.border,
          borderWidth: variant === "outline" ? 1 : 0,
          paddingVertical: dims.pv,
          paddingHorizontal: dims.ph,
          borderRadius: dims.radius,
          opacity: isDisabled ? 0.6 : pressed ? 0.86 : 1,
          transform: [{ scale }],
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {iconNode ? (
        iconNode
      ) : icon ? (
        <Feather name={icon} size={dims.icon} color={palette.fg} />
      ) : null}
      {label ? (
        <Text
          style={[
            styles.label,
            { color: palette.fg, fontSize: dims.font },
            labelStyle,
          ]}
        >
          {label}
        </Text>
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  fullWidth: { width: "100%" },
  label: { fontWeight: "700" },
});
