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

const PRESS_TARGET_SELECTOR =
  '[role="button"]:not([aria-disabled="true"]),[role="tab"]:not([aria-disabled="true"]),button:not(:disabled)';

/**
 * Installs instant Web touch/pointer press-shrink feedback so fast mobile browser taps
 * (even inside ScrollView where Pressable delays pressIn) visibly compress and bounce back.
 */
export function installWebPressFeedback(): () => void {
  if (typeof document === "undefined") return () => {};

  let styleEl = document.getElementById("cc-press-feedback");
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "cc-press-feedback";
    document.head.appendChild(styleEl);
  }
  styleEl.textContent =
    '[role="button"],[role="tab"],button{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;' +
    "transition:opacity 110ms ease,transform 180ms cubic-bezier(0.34,1.56,0.64,1);}" +
    '[role="button"].cc-pressing,[role="tab"].cc-pressing,button.cc-pressing,' +
    '[role="button"]:active:not([aria-disabled="true"]),[role="tab"]:active:not([aria-disabled="true"]),button:active:not(:disabled)' +
    "{opacity:0.76;transform:scale(0.93) !important;}";

  let activeEl: Element | null = null;
  let downAt = 0;
  let startX = 0;
  let startY = 0;
  let clearTimer: ReturnType<typeof setTimeout> | null = null;

  const releaseNow = (immediate = false) => {
    const target = activeEl;
    activeEl = null;
    if (!target) return;
    const wait = immediate ? 0 : Math.max(0, 95 - (Date.now() - downAt));
    if (wait === 0) {
      target.classList.remove("cc-pressing");
      return;
    }
    clearTimer = setTimeout(() => {
      target.classList.remove("cc-pressing");
      clearTimer = null;
    }, wait);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (clearTimer) {
      clearTimeout(clearTimer);
      clearTimer = null;
    }
    if (activeEl) {
      activeEl.classList.remove("cc-pressing");
      activeEl = null;
    }
    const target = (e.target as Element | null)?.closest?.(PRESS_TARGET_SELECTOR);
    if (!target) return;
    activeEl = target;
    downAt = Date.now();
    startX = e.clientX;
    startY = e.clientY;
    target.classList.add("cc-pressing");
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!activeEl) return;
    if (Math.abs(e.clientX - startX) > 8 || Math.abs(e.clientY - startY) > 8) {
      releaseNow(true);
    }
  };

  const onPointerUp = () => releaseNow(false);
  const onPointerCancel = () => releaseNow(true);
  const onTouchStart = () => {};

  document.addEventListener("pointerdown", onPointerDown, { passive: true });
  document.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerup", onPointerUp, { passive: true });
  document.addEventListener("pointercancel", onPointerCancel, { passive: true });
  document.addEventListener("touchstart", onTouchStart, { passive: true });

  return () => {
    if (clearTimer) clearTimeout(clearTimer);
    activeEl?.classList.remove("cc-pressing");
    document.removeEventListener("pointerdown", onPointerDown);
    document.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerup", onPointerUp);
    document.removeEventListener("pointercancel", onPointerCancel);
    document.removeEventListener("touchstart", onTouchStart);
  };
}
