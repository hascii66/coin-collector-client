import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import type { ThemePalette } from "../../utils/theme";

const APP_ICON = require("../../../assets/icon.png");
const USE_NATIVE_DRIVER = Platform.OS !== "web";

export type BrandCoinBadgeSize = "sm" | "md" | "lg";

export interface BrandCoinBadgeProps {
  theme: ThemePalette;
  size?: BrandCoinBadgeSize;
  animated?: boolean;
  showHalo?: boolean;
  style?: StyleProp<ViewStyle>;
}

const SIZE_MAP: Record<
  BrandCoinBadgeSize,
  { stage: number; box: number; radius: number; icon: number; iconRadius: number }
> = {
  sm: { stage: 54, box: 48, radius: 14, icon: 32, iconRadius: 8 },
  md: { stage: 68, box: 62, radius: 18, icon: 42, iconRadius: 10 },
  lg: { stage: 92, box: 84, radius: 24, icon: 58, iconRadius: 14 },
};

export function BrandCoinBadge({
  theme,
  size = "md",
  animated = true,
  showHalo = true,
  style,
}: BrandCoinBadgeProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const floatVal = useRef(new Animated.Value(0)).current;
  const haloVal = useRef(new Animated.Value(0)).current;
  const dims = SIZE_MAP[size];

  useEffect(() => {
    let mounted = true;
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function"
    ) {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setReducedMotion(mq.matches);
      const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.("change", onChange);
      return () => mq.removeEventListener?.("change", onChange);
    }
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReducedMotion(enabled);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!animated || reducedMotion) {
      floatVal.setValue(0);
      haloVal.setValue(0);
      return;
    }

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatVal, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatVal, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    const haloLoop = showHalo
      ? Animated.loop(
          Animated.sequence([
            Animated.timing(haloVal, {
              toValue: 1,
              duration: 2200,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(haloVal, {
              toValue: 0,
              duration: 2200,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
        )
      : null;

    floatLoop.start();
    haloLoop?.start();
    return () => {
      floatLoop.stop();
      haloLoop?.stop();
    };
  }, [animated, reducedMotion, showHalo, floatVal, haloVal]);

  const translateY = floatVal.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -5],
  });
  const coinScale = floatVal.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.03],
  });
  const haloScale = haloVal.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.2],
  });
  const haloOpacity = haloVal.interpolate({
    inputRange: [0, 1],
    outputRange: [0.42, 0.06],
  });

  return (
    <View
      style={[
        styles.stage,
        { width: dims.stage, height: dims.stage },
        style,
      ]}
    >
      {showHalo && (
        <Animated.View
          style={[
            styles.halo,
            {
              width: dims.box + 2,
              height: dims.box + 2,
              borderRadius: dims.radius + 2,
              borderColor: theme.action,
              opacity: haloOpacity,
              transform: [{ scale: haloScale }],
            },
          ]}
        />
      )}
      <Animated.View
        style={[
          styles.box,
          {
            width: dims.box,
            height: dims.box,
            borderRadius: dims.radius,
            backgroundColor: theme.surface,
            borderColor: theme.border,
            transform: [{ translateY }, { scale: coinScale }],
          },
        ]}
      >
        <Image
          source={APP_ICON}
          style={{
            width: dims.icon,
            height: dims.icon,
            borderRadius: dims.iconRadius,
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: "center",
    justifyContent: "center",
  },
  halo: {
    position: "absolute",
    borderWidth: 1.5,
  },
  box: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
