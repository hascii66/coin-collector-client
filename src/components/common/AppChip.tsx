import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { pressFeedback, type ThemePalette } from "../../utils/theme";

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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? theme.actionSoft : theme.surface,
          borderColor: active ? theme.actionInk : theme.border,
          opacity: disabled ? 0.6 : 1,
        },
        !disabled && pressFeedback(pressed),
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
    </Pressable>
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
