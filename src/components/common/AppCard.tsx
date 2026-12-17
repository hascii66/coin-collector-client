import React from "react";
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import type { ThemePalette } from "../../utils/theme";
import { AnimatedPressable, usePressScale } from "./usePressScale";

export interface AppCardProps {
  children: React.ReactNode;
  theme: ThemePalette;
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function AppCard({
  children,
  theme,
  padded = true,
  onPress,
  accessibilityLabel,
  style,
}: AppCardProps) {
  const { pressed, scale, onPressIn, onPressOut } = usePressScale(!onPress, 0.97);
  const baseStyle = [
    styles.card,
    padded && styles.padded,
    { backgroundColor: theme.card, borderColor: theme.border },
    style,
  ];

  if (onPress) {
    return (
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[
          ...baseStyle,
          pressed && { backgroundColor: theme.surface },
          { transform: [{ scale }] },
        ]}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return <View style={baseStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 16,
  },
  padded: {
    padding: 16,
  },
});
