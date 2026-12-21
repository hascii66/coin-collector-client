import React, { act } from "react";
import { createRoot } from "react-dom/client";
import type {
  ScreenshotAnalysis,
  ScreenshotEditableItem,
} from "../../types/slip";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";
import { ScreenshotPreviewSheet } from "../ScreenshotPreviewSheet";
import { TransactionDetailPanel } from "../TransactionDetailPanel";
import { TransactionRow } from "../TransactionRow";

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
  DatePickerField: ({ label }: any) =>
    require("react").createElement("div", null, label),
}));

const ANALYSIS: ScreenshotAnalysis = {
  document_type: "app_screenshot",
  source_app: "grab",
  screenshot_group_id: "sha-grp-1",
  transactions: [
    {
      merchant: "Khao Man Gai",
      amount: 317,
      currency: "THB",
      date: "2026-12-06",
      type: "expense",
      category_suggestion: "Pet Care",
      source_app: "grab",
      source_order_id: "ORD-1",
      is_group_order: true,
      item_count: 2,
      note: "2 items",
      confidence: { amount: 0.55, date: 0.96, merchant: 0.92 },
    },
    {
      merchant: "Tip to driver",
      amount: 20,
      currency: "THB",
      date: "2026-12-06",
      type: "expense",
      category_suggestion: "Food",
      source_app: "grab",
      source_order_id: null,
      is_group_order: false,
      note: "tip",
      confidence: { amount: 0.98, date: 0.98, merchant: 0.99 },
    },
  ],
  summary: {
    total_amount: 337,
    transaction_count: 2,
    date_range: ["2026-12-06", "2026-12-06"],
    warnings: ["Cafe Amazon entry partially cut off — verify"],
  },
  raw_text: "grab",
};

const ITEMS: ScreenshotEditableItem[] = ANALYSIS.transactions.map(
  (tx, idx) => ({
    ...tx,
    id: `item-${idx}`,
    selected: true,
    importStatus: "pending",
  }),
);

describe("ScreenshotPreviewSheet & screenshot badges", () => {
  const t = getTranslations("en");

  it("renders checklist, header summary, warnings, low confidence, fuzzy category + explicit create, and trip Paid by picker", async () => {
    const onToggleItem = jest.fn();
    const onSelectAll = jest.fn();
    const onDeselectAll = jest.fn();
    const onEditItem = jest.fn();
    const onImportSelected = jest.fn();
    const onCreateCategory = jest.fn(async () => ({
      id: "cat-pet",
      user_id: "u1",
      name: "Pet Care",
      type: "expense" as const,
      icon: "tag",
    }));

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(ScreenshotPreviewSheet, {
          visible: true,
          analysis: ANALYSIS,
          items: ITEMS,
          model: "gemini-3.5-flash-lite",
          cached: true,
          categories: [
            {
              id: "c-food",
              user_id: "u1",
              name: "อาหาร",
              type: "expense",
              icon: "coffee",
            },
          ],
          tripMode: true,
          tripMembers: [
            {
              id: "m1",
              trip_id: "t1",
              user_id: "u1",
              role: "owner",
              status: "accepted",
              invited_by_user_id: null,
              invited_email: "alice@example.com",
              display_name: "Alice",
              joined_at: "2026-12-01",
            },
            {
              id: "m2",
              trip_id: "t1",
              user_id: "u2",
              role: "member",
              status: "accepted",
              invited_by_user_id: "u1",
              invited_email: "bob@example.com",
              display_name: "Bob",
              joined_at: "2026-12-01",
            },
          ],
          recorderUserId: "u1",
          theme: LIGHT_THEME,
          t,
          onToggleItem,
          onSelectAll,
          onDeselectAll,
          onEditItem,
          onImportSelected,
          onEditManually: jest.fn(),
          onRetry: jest.fn(),
          onCancel: jest.fn(),
          onCreateCategory,
        }),
      );
    });

    const text = container.textContent ?? "";
    expect(text).toContain("Detected as Grab");
    expect(text).toContain("2 transactions");
    expect(text).toContain(t.slipCachedTag);
    expect(text).toContain(t.onePerMerchantHint);
    expect(text).toContain(t.sameScreenshotGroupHint);
    expect(text).toContain("Cafe Amazon entry partially cut off — verify");
    expect(text).toContain(t.checkThis);
    expect(text).toContain(t.tipTag);
    expect(text).toContain(t.groupOrderTag);
    expect(text).toContain("2 items");
    expect(text).toContain("Create 'Pet Care' category");
    expect(text).toContain("อาหาร");
    expect(text).toContain("Alice");
    expect(text).toContain("Bob");
    expect(text).toContain("Import selected (2)");
    // Never auto-creates category or auto-imports
    expect(onCreateCategory).not.toHaveBeenCalled();
    expect(onImportSelected).not.toHaveBeenCalled();

    const checkboxes = container.querySelectorAll('[role="checkbox"]');
    expect(checkboxes.length).toBe(2);
    expect(checkboxes[0].getAttribute("aria-checked")).toBe("true");

    const buttons = () =>
      Array.from(
        container.querySelectorAll('button, [role="button"]'),
      ) as HTMLElement[];

    await act(async () => {
      buttons()
        .find((b) => b.textContent?.includes("Create 'Pet Care' category"))
        ?.click();
      await Promise.resolve();
    });
    expect(onCreateCategory).toHaveBeenCalledWith("Pet Care", "expense");
    expect(onEditItem).toHaveBeenCalledWith(0, { categoryId: "cat-pet" });

    act(() => {
      buttons()
        .find((b) => b.textContent?.includes("Bob"))
        ?.click();
      buttons()
        .find((b) => b.textContent?.includes(t.deselectAll))
        ?.click();
      buttons()
        .find((b) => b.textContent?.includes("Import selected (2)"))
        ?.click();
    });
    expect(onEditItem).toHaveBeenCalledWith(0, { paidByUserId: "u2" });
    expect(onDeselectAll).toHaveBeenCalledTimes(1);
    expect(onImportSelected).toHaveBeenCalledTimes(1);

    // 0 selected disables Import selected (0)
    act(() => {
      root.render(
        React.createElement(ScreenshotPreviewSheet, {
          visible: true,
          analysis: ANALYSIS,
          items: ITEMS.map((it) => ({ ...it, selected: false })),
          categories: [],
          theme: LIGHT_THEME,
          t,
          onToggleItem,
          onSelectAll,
          onDeselectAll,
          onEditItem,
          onImportSelected,
          onEditManually: jest.fn(),
          onRetry: jest.fn(),
          onCancel: jest.fn(),
        }),
      );
    });
    const importBtn = buttons().find((b) =>
      b.textContent?.includes("Import selected (0)"),
    );
    expect(importBtn).toBeTruthy();
    expect(
      importBtn?.getAttribute("aria-disabled") === "true" ||
        (importBtn as HTMLButtonElement | undefined)?.disabled === true,
    ).toBe(true);

    act(() => root.unmount());
  });

  it("renders source_app badge on TransactionRow and group line on TransactionDetailPanel", () => {
    const tx = {
      id: "tx-grab",
      user_id: "u1",
      type: "expense" as const,
      amount: 317,
      currency: "THB",
      original_amount: 317,
      exchange_rate: 1,
      base_amount: 317,
      category: "Food",
      date: "2026-12-06",
      note: "Khao Man Gai",
      source_app: "grab" as const,
      screenshot_group_id: "sha-grp-1",
      source_order_id: "ORD-1",
      is_group_order: false,
    };

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TransactionRow, {
          item: tx,
          baseCurrency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          onPress: jest.fn(),
        }),
      );
    });
    expect(container.textContent).toContain("Grab");

    act(() => {
      root.render(
        React.createElement(TransactionDetailPanel, {
          transaction: tx,
          currency: "THB",
          lang: "en",
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
          onClose: jest.fn(),
          onEdit: jest.fn(),
          onDelete: jest.fn(async () => {}),
        }),
      );
    });
    expect(container.textContent).toContain("Source: Grab");
    expect(container.textContent).toContain(t.fromScreenshotGroup);
    act(() => root.unmount());
  });

  it("has EN and TH translations for all screenshot keys", () => {
    const en = getTranslations("en");
    const th = getTranslations("th");
    const keys: (keyof typeof en)[] = [
      "docTypeAppScreenshot",
      "scanSlipReceiptOrScreenshot",
      "scanSlipReceiptOrAppScreenshot",
      "screenshotPreviewTitle",
      "detectedAsAppTemplate",
      "screenshotSummaryTemplate",
      "selectAll",
      "deselectAll",
      "importSelectedTemplate",
      "importingProgressTemplate",
      "importedStatus",
      "alreadyImportedStatus",
      "failedStatus",
      "queuedOfflineStatus",
      "onePerMerchantHint",
      "sameScreenshotGroupHint",
      "tipTag",
      "groupOrderTag",
      "fromScreenshotGroup",
      "sourceAppTemplate",
      "noTransactionsDetected",
      "partlyCutOffVerify",
      "importSummaryToastTemplate",
      "importSummaryWithQueuedTemplate",
    ];
    for (const k of keys) {
      expect(typeof en[k]).toBe("string");
      expect(en[k].trim().length).toBeGreaterThan(0);
      expect(typeof th[k]).toBe("string");
      expect(th[k].trim().length).toBeGreaterThan(0);
    }
  });
});
