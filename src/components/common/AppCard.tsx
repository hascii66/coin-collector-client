import React from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { pressFeedback, type ThemePalette } from "../../utils/theme";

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
  const baseStyle = [
    styles.card,
    padded && styles.padded,
    { backgroundColor: theme.card, borderColor: theme.border },
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          ...baseStyle,
          pressed && { backgroundColor: theme.surface },
          pressFeedback(pressed),
        ]}
      >
        {children}
      </Pressable>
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
