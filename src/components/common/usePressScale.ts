import { useCallback, useRef, useState } from "react";
import { Animated, Platform, Pressable } from "react-native";

export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const USE_NATIVE_DRIVER = Platform.OS !== "web";

/**
 * Shared spring press-scale hook for buttons, chips, and interactive cards:
 * compresses smoothly while pressed and springs back to original scale on release.
 */
export function usePressScale(disabled = false, pressedScale = 0.94) {
  const [pressed, setPressed] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = useCallback(() => {
    if (disabled) return;
    setPressed(true);
    Animated.spring(scale, {
      toValue: pressedScale,
      speed: 48,
      bounciness: 3,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [disabled, pressedScale, scale]);

  const onPressOut = useCallback(() => {
    setPressed(false);
    Animated.spring(scale, {
      toValue: 1,
      speed: 26,
      bounciness: 9,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [scale]);

  return { pressed, scale, onPressIn, onPressOut };
}
