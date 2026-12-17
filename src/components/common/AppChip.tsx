import React from "react";
import {
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import type { ThemePalette } from "../../utils/theme";
import { AnimatedPressable, usePressScale } from "./usePressScale";

export interface AppChipProps {
  label: string;
  active?: boolean;
  onPress: () => void;
  theme: ThemePalette;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function AppChip({
  label,
  active = false,
  onPress,
  theme,
  disabled = false,
  style,
}: AppChipProps) {
  const { pressed, scale, onPressIn, onPressOut } = usePressScale(
    disabled,
    0.94,
  );
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[
        styles.chip,
        {
          backgroundColor: active ? theme.actionSoft : theme.surface,
          borderColor: active ? theme.actionInk : theme.border,
          opacity: disabled ? 0.6 : pressed ? 0.85 : 1,
          transform: [{ scale }],
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: active ? theme.actionInk : theme.textSecondary },
        ]}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  text: { fontSize: 12, fontWeight: "700" },
});
