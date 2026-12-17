import React, { act } from "react";
import { Animated } from "react-native";
import { createRoot } from "react-dom/client";
import { AppButton, AppChip, installWebPressFeedback } from "../common";
import { LIGHT_THEME, pressFeedback } from "../../utils/theme";

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

describe("Tactile Spring Press Feedback", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("AppButton and AppChip shrink on pressIn and spring back to 1 on release", () => {
    const springSpy = jest.spyOn(Animated, "spring");
    const onPress = jest.fn();

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(
          "div",
          null,
          React.createElement(AppButton, {
            label: "Save",
            variant: "primary",
            theme: LIGHT_THEME,
            onPress,
          }),
          React.createElement(AppChip, {
            label: "Food",
            theme: LIGHT_THEME,
            onPress,
          }),
        ),
      );
    });

    // Trigger pressFeedback values directly
    expect(pressFeedback(true).transform).toEqual([{ scale: 0.94 }]);
    expect(pressFeedback(false).transform).toEqual([{ scale: 1 }]);

    // Verify Animated.spring targets 0.94 on pressIn and returns to 1 on pressOut
    const btn = container.querySelector("button") as HTMLButtonElement;
    expect(btn).not.toBeNull();
    act(() => {
      btn.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0.94 }),
    );
    act(() => {
      btn.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
      btn.click();
    });
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1 }),
    );
    expect(onPress).toHaveBeenCalledTimes(1);

    act(() => root.unmount());
  });

  it("installWebPressFeedback applies cc-pressing immediately on pointerdown, holds on quick release, and cancels on scroll drag", () => {
    jest.useFakeTimers();
    const cleanup = installWebPressFeedback();

    const btn = document.createElement("button");
    document.body.appendChild(btn);

    const down = new Event("pointerdown", { bubbles: true }) as PointerEvent;
    Object.assign(down, { clientX: 10, clientY: 20 });
    btn.dispatchEvent(down);
    expect(btn.classList.contains("cc-pressing")).toBe(true);

    // Quick release holds cc-pressing until minimum visual dip elapses
    document.dispatchEvent(new Event("pointerup", { bubbles: true }));
    expect(btn.classList.contains("cc-pressing")).toBe(true);
    jest.advanceTimersByTime(100);
    expect(btn.classList.contains("cc-pressing")).toBe(false);

    // Drag > 8px cancels press state immediately
    btn.dispatchEvent(down);
    expect(btn.classList.contains("cc-pressing")).toBe(true);
    const move = new Event("pointermove", { bubbles: true }) as PointerEvent;
    Object.assign(move, { clientX: 10, clientY: 35 });
    document.dispatchEvent(move);
    expect(btn.classList.contains("cc-pressing")).toBe(false);

    cleanup();
    btn.remove();
    jest.useRealTimers();
  });
});
