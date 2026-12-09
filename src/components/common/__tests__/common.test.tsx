import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { AppButton, AppCard, AppChip } from "../index";
import { DARK_THEME, LIGHT_THEME } from "../../../utils/theme";

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

describe("Common UI Components (AppButton, AppChip, AppCard)", () => {
  it("AppButton invokes onPress when enabled and blocks press when disabled or loading", () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    const onPress = jest.fn();

    act(() => {
      root.render(
        React.createElement(AppButton, {
          label: "Save",
          icon: "check",
          variant: "primary",
          theme: LIGHT_THEME,
          onPress,
        }),
      );
    });
    expect(container.textContent).toContain("Save");
    act(() => {
      container.querySelector("button")?.click();
    });
    expect(onPress).toHaveBeenCalledTimes(1);

    act(() => {
      root.render(
        React.createElement(AppButton, {
          label: "Saving...",
          loading: true,
          theme: LIGHT_THEME,
          onPress,
        }),
      );
    });
    act(() => {
      container.querySelector("button")?.click();
    });
    expect(onPress).toHaveBeenCalledTimes(1);

    act(() => root.unmount());
  });

  it("AppChip renders label and fires onPress", () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    const onPress = jest.fn();

    act(() => {
      root.render(
        React.createElement(AppChip, {
          label: "THB",
          active: true,
          theme: LIGHT_THEME,
          onPress,
        }),
      );
    });
    expect(container.textContent).toBe("THB");
    act(() => {
      container.querySelector("button")?.click();
    });
    expect(onPress).toHaveBeenCalledTimes(1);

    act(() => root.unmount());
  });

  it("AppCard renders as static container or interactive button when onPress is provided", () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    const onPress = jest.fn();

    act(() => {
      root.render(
        React.createElement(
          AppCard,
          { theme: LIGHT_THEME },
          React.createElement("span", null, "Static"),
        ),
      );
    });
    expect(container.querySelector("button")).toBeNull();
    expect(container.textContent).toBe("Static");

    act(() => {
      root.render(
        React.createElement(
          AppCard,
          { theme: LIGHT_THEME, onPress },
          React.createElement("span", null, "Interactive"),
        ),
      );
    });
    act(() => {
      container.querySelector("button")?.click();
    });
    expect(onPress).toHaveBeenCalledTimes(1);

    act(() => root.unmount());
  });

  it("AppButton lucky variant uses Carmine Red tokens separate from expense colors", () => {
    expect(LIGHT_THEME.lucky).toBe("#9E1B32");
    expect(DARK_THEME.lucky).toBe("#D9465F");
    expect(LIGHT_THEME.lucky).not.toBe(LIGHT_THEME.expense);
    expect(DARK_THEME.lucky).not.toBe(DARK_THEME.expense);

    const container = document.createElement("div");
    const root = createRoot(container);
    const onPress = jest.fn();
    act(() => {
      root.render(
        React.createElement(AppButton, {
          label: "Add Transaction",
          icon: "plus",
          variant: "lucky",
          theme: LIGHT_THEME,
          onPress,
        }),
      );
    });
    expect(container.textContent).toContain("Add Transaction");
    act(() => {
      container.querySelector("button")?.click();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });
});
