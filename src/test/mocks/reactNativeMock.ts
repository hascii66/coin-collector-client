import React from "react";

export const Platform = {
  OS: "web",
  select: <T>(obj: Record<string, T>): T | undefined => obj.web ?? obj.default,
};

export const Share = {
  share: jest.fn(async () => ({ action: "sharedAction" })),
};

export const useColorScheme = jest.fn(() => "light");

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
    accessibilityRole: _ar,
    accessibilityLabel: _al,
    accessibilityState: _as,
    keyboardType: _kt,
    placeholderTextColor: _ptc,
    hitSlop: _hs,
    style,
    ...clean
  } = rest;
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
  disabled,
  ...rest
}: any) =>
  React.createElement(
    "button",
    {
      ...domProps(rest),
      disabled,
      onClick: disabled ? undefined : onPress,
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
