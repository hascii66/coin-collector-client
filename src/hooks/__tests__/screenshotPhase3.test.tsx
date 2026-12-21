import React, { act } from "react";
import { createRoot } from "react-dom/client";
import {
  useSourceAppFilter,
  SOURCE_APP_FILTER_STORAGE_KEY,
} from "../useSourceAppFilter";
import {
  computeGroupReconciliation,
  useScreenshotGroups,
} from "../useScreenshotGroups";
import {
  MAX_SCREENSHOT_GROUPS,
  SCREENSHOT_GROUPS_STORAGE_KEY,
  screenshotGroupService,
} from "../../services/screenshotGroupService";
import { transactionService } from "../../services/transactionService";
import { reportService } from "../../services/reportService";
import * as apiClient from "../../services/apiClient";
import { SourceAppFilterChips } from "../../components/SourceAppFilterChips";
import { TransactionDetailPanel } from "../../components/TransactionDetailPanel";
import { ScreenshotPreviewSheet } from "../../components/ScreenshotPreviewSheet";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

jest.mock("../../components/BottomSheet", () => ({
  BottomSheet: ({ visible, title, children, footer }: any) =>
    visible
      ? require("react").createElement("div", null, title, children, footer)
      : null,
}));

jest.mock("../../components/DatePickerField", () => ({
  DatePickerField: ({ label }: any) =>
    require("react").createElement("div", null, label),
}));

describe("Phase 3 — source-app filter, screenshot groups, and bulk retry UX", () => {
  const t = getTranslations("en");

  beforeEach(() => {
    window.localStorage.clear();
    jest.restoreAllMocks();
  });

  it("persists source-app filter at cc_source_app_filter_v1 and wires source_app to transaction/report services", async () => {
    let latest: ReturnType<typeof useSourceAppFilter> | null = null;
    function Harness() {
      latest = useSourceAppFilter();
      return null;
    }
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => {
      root.render(React.createElement(Harness));
      await Promise.resolve();
    });
    expect(latest!.selectedSourceApp).toBe("all");
    expect(latest!.activeSourceApp).toBeUndefined();

    act(() => {
      latest!.setSelectedSourceApp("grab");
    });
    expect(latest!.selectedSourceApp).toBe("grab");
    expect(window.localStorage.getItem(SOURCE_APP_FILTER_STORAGE_KEY)).toBe(
      "grab",
    );
    act(() => root.unmount());

    // Reload picks up persisted value
    const root2 = createRoot(container);
    await act(async () => {
      root2.render(React.createElement(Harness));
      await Promise.resolve();
    });
    expect(latest!.selectedSourceApp).toBe("grab");
    act(() => root2.unmount());

    // Service wiring checks
    const reqSpy = jest
      .spyOn(apiClient, "apiRequest")
      .mockResolvedValue({ items: [], total_count: 0 });
    await transactionService.listByMonth("2026-12", 1, "acc-1", "grab");
    expect(String(reqSpy.mock.calls[0][0])).toContain("source_app=grab");
    await transactionService.search({ source_app: "lineman", limit: 20 });
    expect(String(reqSpy.mock.calls[1][0])).toContain("source_app=lineman");
    await reportService.monthly("2026-12", 1, "acc-1", "foodpanda");
    expect(String(reqSpy.mock.calls[2][0])).toContain("source_app=foodpanda");
    await transactionService.getByGroup("grp-1");
    expect(String(reqSpy.mock.calls[3][0])).toContain(
      "/api/v1/transactions/groups/grp-1",
    );

    // SourceAppFilterChips renders Totals in {app} when selected
    const onSelect = jest.fn();
    const chipRoot = createRoot(container);
    act(() => {
      chipRoot.render(
        React.createElement(SourceAppFilterChips, {
          selectedApp: "grab",
          onSelect,
          theme: LIGHT_THEME,
          t,
        }),
      );
    });
    expect(container.textContent).toContain("Grab");
    expect(container.textContent).toContain("LINEMAN");
    expect(container.textContent).toContain("Totals in Grab");
    act(() => chipRoot.unmount());
  });

  it("caps cc_screenshot_groups_v1 at 50 entries and computes reconciliation states", async () => {
    for (let i = 0; i < MAX_SCREENSHOT_GROUPS + 5; i += 1) {
      await screenshotGroupService.save({
        screenshot_group_id: `grp-${i}`,
        source_app: "grab",
        summary_total: 100 + i,
        transaction_count: 2,
        imported_at: "2026-12-21T00:00:00Z",
      });
    }
    const stored = await screenshotGroupService.list();
    expect(stored.length).toBe(MAX_SCREENSHOT_GROUPS);
    expect(stored[0].screenshot_group_id).toBe(
      `grp-${MAX_SCREENSHOT_GROUPS + 4}`,
    );
    expect(
      window.localStorage.getItem(SCREENSHOT_GROUPS_STORAGE_KEY),
    ).toBeTruthy();

    expect(
      computeGroupReconciliation(250, 2, {
        screenshot_group_id: "g1",
        summary_total: 250,
        transaction_count: 2,
        imported_at: "",
      }),
    ).toBe("reconciled");
    expect(
      computeGroupReconciliation(150, 1, {
        screenshot_group_id: "g1",
        summary_total: 250,
        transaction_count: 2,
        imported_at: "",
      }),
    ).toBe("mismatch");
    expect(computeGroupReconciliation(100, 1, null)).toBe("unknown");
  });

  it("renders reconciled and mismatch group sections in TransactionDetailPanel", () => {
    const baseTx = {
      id: "t1",
      user_id: "u1",
      type: "expense" as const,
      amount: 120,
      base_amount: 120,
      currency: "THB",
      category: "Food",
      date: "2026-12-06",
      note: "Khao Man Gai",
      source_app: "grab" as const,
      screenshot_group_id: "grp-1",
    };
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TransactionDetailPanel, {
          transaction: baseTx,
          currency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
          groupDetailOverride: {
            items: [
              baseTx,
              { ...baseTx, id: "t2", amount: 80, base_amount: 80, note: "Tea" },
            ],
            totalAmount: 200,
            expectedTotal: 200,
            expectedCount: 2,
            status: "reconciled",
            loading: false,
          },
          onClose: jest.fn(),
          onEdit: jest.fn(),
          onDelete: jest.fn(async () => {}),
        }),
      );
    });
    expect(container.textContent).toContain("Reconciled ✓");
    expect(container.textContent).toContain("Group total");

    act(() => {
      root.render(
        React.createElement(TransactionDetailPanel, {
          transaction: baseTx,
          currency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
          groupDetailOverride: {
            items: [baseTx],
            totalAmount: 120,
            expectedTotal: 200,
            expectedCount: 2,
            status: "mismatch",
            loading: false,
          },
          onClose: jest.fn(),
          onEdit: jest.fn(),
          onDelete: jest.fn(async () => {}),
        }),
      );
    });
    expect(container.textContent).toContain("Mismatch");
    expect(container.textContent).toContain(t.groupMismatchHint);
    act(() => root.unmount());
  });

  it("blocks deleting screenshot groups containing trip-mirrored rows and deletes personal-only groups", async () => {
    await screenshotGroupService.save({
      screenshot_group_id: "grp-trip",
      source_app: "grab",
      summary_total: 200,
      transaction_count: 1,
      imported_at: "2026-12-21T00:00:00Z",
    });
    await screenshotGroupService.save({
      screenshot_group_id: "grp-ok",
      source_app: "lineman",
      summary_total: 100,
      transaction_count: 1,
      imported_at: "2026-12-21T00:00:00Z",
    });

    const getGroupSpy = jest
      .spyOn(transactionService, "getByGroup")
      .mockImplementation(async (gid) =>
        gid === "grp-trip"
          ? {
              screenshot_group_id: "grp-trip",
              count: 1,
              total_amount: 200,
              items: [
                {
                  id: "tx-trip-mirror",
                  user_id: "u1",
                  type: "expense",
                  amount: 200,
                  category: "Food",
                  date: "2026-12-06",
                  note: "Trip Grab",
                  trip_transaction_id: "tt-1",
                },
              ],
            }
          : {
              screenshot_group_id: "grp-ok",
              count: 1,
              total_amount: 100,
              items: [
                {
                  id: "tx-personal",
                  user_id: "u1",
                  type: "expense",
                  amount: 100,
                  category: "Food",
                  date: "2026-12-06",
                  note: "Lunch",
                },
              ],
            },
      );
    const removeSpy = jest
      .spyOn(transactionService, "remove")
      .mockResolvedValue(undefined);
    const onDeleted = jest.fn();

    let latest: ReturnType<typeof useScreenshotGroups> | null = null;
    function Harness() {
      latest = useScreenshotGroups(onDeleted);
      return null;
    }
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => {
      root.render(React.createElement(Harness));
      await Promise.resolve();
    });

    let blockedRes: any;
    await act(async () => {
      blockedRes = await latest!.deleteGroup(
        "grp-trip",
        t.groupTripMirrorBlocked,
      );
    });
    expect(blockedRes.blocked).toBe(true);
    expect(blockedRes.error).toBe(t.groupTripMirrorBlocked);
    expect(removeSpy).not.toHaveBeenCalled();

    let okRes: any;
    await act(async () => {
      okRes = await latest!.deleteGroup("grp-ok", t.groupTripMirrorBlocked);
    });
    expect(getGroupSpy).toHaveBeenCalledWith("grp-ok");
    expect(okRes.deleted).toBe(1);
    expect(removeSpy).toHaveBeenCalledWith("tx-personal");
    expect(onDeleted).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });

  it("renders partial-import summary, keeps failed rows retryable, and shows 429 countdown pause", () => {
    const onImportSelected = jest.fn();
    const container = document.createElement("div");
    const root = createRoot(container);
    act(() => {
      root.render(
        React.createElement(ScreenshotPreviewSheet, {
          visible: true,
          analysis: {
            document_type: "app_screenshot",
            source_app: "grab",
            screenshot_group_id: "grp-partial",
            transactions: [],
            summary: {
              total_amount: 300,
              transaction_count: 3,
              date_range: ["2026-12-06", "2026-12-06"],
              warnings: [],
            },
            raw_text: "",
          },
          items: [
            {
              id: "0",
              merchant: "A",
              amount: 100,
              currency: "THB",
              date: "2026-12-06",
              type: "expense",
              category_suggestion: "food",
              source_app: "grab",
              is_group_order: false,
              note: "",
              confidence: {},
              selected: true,
              importStatus: "imported",
            },
            {
              id: "1",
              merchant: "B",
              amount: 100,
              currency: "THB",
              date: "2026-12-06",
              type: "expense",
              category_suggestion: "food",
              source_app: "grab",
              is_group_order: false,
              note: "",
              confidence: {},
              selected: true,
              importStatus: "duplicate",
            },
            {
              id: "2",
              merchant: "C",
              amount: 100,
              currency: "THB",
              date: "2026-12-06",
              type: "expense",
              category_suggestion: "food",
              source_app: "grab",
              is_group_order: false,
              note: "",
              confidence: {},
              selected: true,
              importStatus: "failed",
              importError: "Rate limited",
            },
          ],
          importResult: {
            imported: 1,
            duplicates: 1,
            failed: 1,
            items: [],
          },
          rateLimitRemainingSec: 45,
          categories: [],
          theme: LIGHT_THEME,
          t,
          onToggleItem: jest.fn(),
          onSelectAll: jest.fn(),
          onDeselectAll: jest.fn(),
          onEditItem: jest.fn(),
          onImportSelected,
          onEditManually: jest.fn(),
          onRetry: jest.fn(),
          onCancel: jest.fn(),
        }),
      );
    });
    expect(container.textContent).toContain(
      "Imported 1 · Skipped 1 · Failed 1",
    );
    expect(container.textContent).toContain(t.rateLimitPauseHint);
    expect(container.textContent).toContain("00:45");
    expect(container.textContent).toContain("Retry failed (1)");
    act(() => root.unmount());
  });
});
