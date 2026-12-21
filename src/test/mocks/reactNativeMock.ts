import React from "react";

export const Platform = {
  OS: "web",
  select: <T>(obj: Record<string, T>): T | undefined => obj.web ?? obj.default,
};

export const Share = {
  share: jest.fn(async () => ({ action: "sharedAction" })),
};

export const useColorScheme = jest.fn(() => "light");
export const useWindowDimensions = jest.fn(() => ({
  width: 1024,
  height: 768,
  scale: 1,
  fontScale: 1,
}));

export const AccessibilityInfo = {
  isReduceMotionEnabled: jest.fn(async () => false),
};

export const AppState = {
  currentState: "active",
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
};

function flattenStyle(style: unknown): Record<string, unknown> | undefined {
  if (!style) return undefined;
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.filter(Boolean).map(flattenStyle));
  }
  return typeof style === "object"
    ? (style as Record<string, unknown>)
    : undefined;
}

function domProps(rest: Record<string, any>): Record<string, any> {
  const {
    numberOfLines: _nol,
    accessibilityRole,
    accessibilityLabel,
    accessibilityState,
    accessibilityViewIsModal: _avm,
    keyboardType: _kt,
    placeholderTextColor: _ptc,
    hitSlop: _hs,
    style,
    ...clean
  } = rest;
  if (accessibilityRole) clean.role = accessibilityRole;
  if (accessibilityLabel) clean["aria-label"] = accessibilityLabel;
  if (accessibilityState && typeof accessibilityState.checked === "boolean") {
    clean["aria-checked"] = String(accessibilityState.checked);
  }
  if (accessibilityState && typeof accessibilityState.disabled === "boolean") {
    clean["aria-disabled"] = String(accessibilityState.disabled);
  }
  const flat = flattenStyle(style);
  if (flat) clean.style = flat;
  return clean;
}

export const StyleSheet = {
  create: <T extends Record<string, unknown>>(styles: T): T => styles,
  flatten: flattenStyle,
};

export const View = ({ children, ...rest }: any) =>
  React.createElement("div", domProps(rest), children);
export const ScrollView = ({ children, ...rest }: any) =>
  React.createElement("div", domProps(rest), children);
export const Text = ({ children, ...rest }: any) =>
  React.createElement("span", domProps(rest), children);
export const Pressable = ({
  children,
  onPress,
  onLongPress,
  onPressIn,
  onPressOut,
  disabled,
  ...rest
}: any) =>
  React.createElement(
    "button",
    {
      ...domProps(rest),
      disabled,
      onClick: disabled ? undefined : onPress,
      onMouseDown: disabled ? undefined : onPressIn,
      onMouseUp: disabled ? undefined : onPressOut,
      onMouseLeave: disabled ? undefined : onPressOut,
      onContextMenu: disabled ? undefined : onLongPress,
    },
    typeof children === "function" ? children({ pressed: false }) : children,
  );
export const TextInput = ({ value, onChangeText, ...rest }: any) =>
  React.createElement("input", {
    ...domProps(rest),
    value: value ?? "",
    onChange: (e: any) => onChangeText?.(e.target.value),
  });
export const Modal = ({ visible, children }: any) =>
  visible
    ? React.createElement("div", { "data-testid": "modal" }, children)
    : null;
export const Image = ({ source, ...rest }: any) =>
  React.createElement("img", {
    ...domProps(rest),
    src: typeof source === "string" ? source : "mock-image",
  });
export const KeyboardAvoidingView = ({ children, ...rest }: any) =>
  React.createElement("div", domProps(rest), children);

class MockAnimatedValue {
  _val: number;
  constructor(v: number) {
    this._val = v;
  }
  setValue(v: number) {
    this._val = v;
  }
  interpolate(cfg: { outputRange: (number | string)[] }) {
    return cfg.outputRange[0];
  }
}

const noopAnim = () => ({
  start: (cb?: (res: { finished: boolean }) => void) =>
    cb?.({ finished: true }),
  stop: () => {},
});

export const Animated = {
  Value: MockAnimatedValue,
  View: ({ children, ...rest }: any) =>
    React.createElement("div", domProps(rest), children),
  createAnimatedComponent: (Comp: any) => Comp,
  timing: noopAnim,
  spring: noopAnim,
  parallel: noopAnim,
  sequence: noopAnim,
  stagger: noopAnim,
  loop: noopAnim,
};

export const Easing = {
  ease: (t: number) => t,
  inOut: (fn: (t: number) => number) => fn,
  out: (fn: (t: number) => number) => fn,
  cubic: (t: number) => t,
  bezier: () => (t: number) => t,
};
