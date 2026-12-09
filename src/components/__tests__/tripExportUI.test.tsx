import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { TripExportSheet } from "../TripExportSheet";
import type { TripExportViewModel } from "../../hooks/useTripExport";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

jest.mock("../BottomSheet", () => ({
  BottomSheet: ({ visible, title, children, footer }: any) =>
    visible
      ? require("react").createElement("div", null, title, children, footer)
      : null,
}));

jest.mock("../DatePickerField", () => ({
  DatePickerField: ({ label, picker }: any) =>
    require("react").createElement(
      "div",
      { "data-testid": `date-${label}` },
      `${label}:${picker.value}`,
    ),
}));

function makeVm(
  overrides: Partial<TripExportViewModel> = {},
): TripExportViewModel {
  return {
    format: "csv",
    setFormat: jest.fn(),
    useDateRange: false,
    setUseDateRange: jest.fn(),
    fromDate: "2026-12-01",
    setFromDate: jest.fn(),
    toDate: "2026-12-09",
    setToDate: jest.fn(),
    busy: false,
    error: null,
    successMessage: null,
    lastFilename: null,
    clearFeedback: jest.fn(),
    runExport: jest.fn(async () => true),
    ...overrides,
  };
}

describe("TripExportSheet UI", () => {
  const t = getTranslations("en");

  it("renders format chips, optional date range, status toasts, and invokes runExport", () => {
    const vm = makeVm({
      useDateRange: true,
      successMessage: t.exportReady,
    });
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TripExportSheet, {
          visible: true,
          tripName: "Kyoto Autumn",
          vm,
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
        }),
      );
    });

    expect(container.textContent).toContain("Kyoto Autumn");
    expect(container.textContent).toContain(t.exportAsCsv);
    expect(container.textContent).toContain(t.exportAsJson);
    expect(container.textContent).toContain(`${t.searchFromLabel}:2026-12-01`);
    expect(container.textContent).toContain(`${t.searchToLabel}:2026-12-09`);
    expect(container.textContent).toContain(t.exportReady);

    const buttons = Array.from(container.querySelectorAll("button"));
    const jsonChip = buttons.find((b) => b.textContent === t.exportAsJson);
    act(() => jsonChip?.click());
    expect(vm.setFormat).toHaveBeenCalledWith("json");

    const exportBtn = buttons.find((b) => b.textContent === t.exportTrip);
    act(() => exportBtn?.click());
    expect(vm.runExport).toHaveBeenCalledTimes(1);

    act(() => {
      root.render(
        React.createElement(TripExportSheet, {
          visible: true,
          tripName: "Kyoto Autumn",
          vm: makeVm({ busy: true, error: t.notTripMember }),
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
        }),
      );
    });

    expect(container.textContent).toContain(t.exporting);
    expect(container.textContent).toContain(t.notTripMember);
    act(() => root.unmount());
  });
});
