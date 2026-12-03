import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { ThemePalette } from '../utils/theme';

const WEB_STYLE_ID = 'cc-shimmer-keyframes';
let webStyleInjected = false;

function ensureWebShimmerStyles(): void {
  if (webStyleInjected || Platform.OS !== 'web' || typeof document === 'undefined') return;
  if (!document.getElementById(WEB_STYLE_ID)) {
    const style = document.createElement('style');
    style.id = WEB_STYLE_ID;
    style.textContent =
      '@keyframes ccShimmerSweep{0%{background-position:200% 0}100%{background-position:-200% 0}}' +
      '@media (prefers-reduced-motion: reduce){.cc-shimmer{animation:none!important}}';
    document.head.appendChild(style);
  }
  webStyleInjected = true;
}

// Single shared native pulse clock so every shimmer block stays in phase with one animation loop.
const sharedPulse = new Animated.Value(0);
let activeNativeMounts = 0;
let pulseAnimation: Animated.CompositeAnimation | null = null;

function subscribeNativeShimmer(reducedMotion: boolean): () => void {
  if (reducedMotion) return () => {};
  activeNativeMounts += 1;
  if (activeNativeMounts === 1) {
    sharedPulse.setValue(0);
    pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(sharedPulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(sharedPulse, {
          toValue: 0,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseAnimation.start();
  }
  return () => {
    activeNativeMounts = Math.max(0, activeNativeMounts - 1);
    if (activeNativeMounts === 0 && pulseAnimation) {
      pulseAnimation.stop();
      pulseAnimation = null;
    }
  };
}

const nativeOpacity = sharedPulse.interpolate({
  inputRange: [0, 1],
  outputRange: [0.48, 1],
});

export interface ShimmerBlockProps {
  theme: ThemePalette;
  width?: DimensionValue;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function ShimmerBlock({
  theme,
  width = '100%',
  height,
  borderRadius = 8,
  style,
}: ShimmerBlockProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') {
      ensureWebShimmerStyles();
      return;
    }
    let mounted = true;
    let unsubscribe = () => {};
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (!mounted) return;
        setReducedMotion(enabled);
        unsubscribe = subscribeNativeShimmer(enabled);
      })
      .catch(() => {
        if (!mounted) return;
        unsubscribe = subscribeNativeShimmer(false);
      });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  if (Platform.OS === 'web') {
    ensureWebShimmerStyles();
    const base = theme.skeleton;
    const highlight = theme.mode === 'dark' ? '#3A3A42' : '#F4F4F6';
    const flat = StyleSheet.flatten(style) ?? {};
    return React.createElement('div', {
      className: 'cc-shimmer',
      'aria-hidden': true,
      style: {
        boxSizing: 'border-box',
        flexShrink: 0,
        width: typeof width === 'number' ? `${width}px` : width,
        height: `${height}px`,
        borderRadius: `${borderRadius}px`,
        backgroundColor: base,
        backgroundImage: `linear-gradient(90deg, ${base} 25%, ${highlight} 50%, ${base} 75%)`,
        backgroundSize: '200% 100%',
        animation: 'ccShimmerSweep 1.35s ease-in-out infinite',
        ...flat,
      },
    });
  }

  return (
    <Animated.View
      accessible={false}
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: theme.skeleton,
          opacity: reducedMotion ? 0.72 : nativeOpacity,
        },
        style,
      ]}
    />
  );
}
