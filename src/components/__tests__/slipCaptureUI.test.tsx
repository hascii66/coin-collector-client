import React, { act } from "react";
import { createRoot } from "react-dom/client";
import type { SlipCaptureViewModel } from "../../hooks/useSlipCapture";
import type { SlipAnalysis } from "../../types/slip";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";
import { SlipCaptureSheet } from "../SlipCaptureSheet";
import { SlipConsentSheet } from "../SlipConsentSheet";
import { SlipPreviewSheet } from "../SlipPreviewSheet";
import { TransactionFormModal } from "../TransactionFormModal";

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

jest.mock("../../hooks/useFxRate", () => ({
  useFxRate: () => ({
    loading: false,
    error: null,
    lookup: jest.fn(async () => 1),
    clearError: jest.fn(),
  }),
}));

describe("Slip AI Capture UI components & i18n", () => {
  const t = getTranslations("en");

  it("SlipConsentSheet invokes accept, decline, and learn-more callbacks", () => {
    const onAccept = jest.fn();
    const onDecline = jest.fn();
    const onLearnMore = jest.fn();
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(SlipConsentSheet, {
          visible: true,
          theme: LIGHT_THEME,
          t,
          onAccept,
          onDecline,
          onLearnMore,
          onClose: jest.fn(),
        }),
      );
    });

    expect(container.textContent).toContain(t.slipConsentPoint1);
    expect(container.textContent).toContain(t.slipConsentPoint2);

    const buttons = Array.from(
      container.querySelectorAll('button, [role="button"]'),
    ) as HTMLElement[];

    act(() => {
      buttons.find((b) => b.textContent?.includes(t.learnMore))?.click();
      buttons
        .find((b) => b.textContent?.includes(t.slipConsentAccept))
        ?.click();
      buttons
        .find((b) => b.textContent?.includes(t.slipConsentDecline))
        ?.click();
    });

    expect(onLearnMore).toHaveBeenCalledTimes(1);
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onDecline).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });

  it("SlipPreviewSheet highlights low confidence (<0.7), matches fuzzy categories, creates category only on explicit click, and never auto-submits", async () => {
    const analysis: SlipAnalysis = {
      amount: 190,
      currency: "THB",
      date: "2026-12-17",
      merchant: "7-Eleven",
      type: "expense",
      category_suggestion: "Pet Care",
      confidence: {
        amount: 0.55,
        date: 0.92,
        merchant: 0.6,
        type: 0.95,
      },
      raw_text: "7-Eleven 190 THB",
      warnings: ["date inferred from local timezone"],
    };

    const onApply = jest.fn();
    const onCreateCategory = jest.fn(async () => ({
      id: "cat-new",
      user_id: "u1",
      name: "Pet Care",
      type: "expense" as const,
      icon: "tag",
    }));

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(SlipPreviewSheet, {
          visible: true,
          analysis,
          categories: [
            {
              id: "c1",
              user_id: "u1",
              name: "อาหาร",
              type: "expense",
              icon: "coffee",
            },
          ],
          theme: LIGHT_THEME,
          t,
          onApply,
          onEditManually: jest.fn(),
          onRetry: jest.fn(),
          onCancel: jest.fn(),
          onCreateCategory,
        }),
      );
    });

    const text = container.textContent ?? "";
    expect(text).toContain(t.checkThis);
    expect(text).toContain("date inferred from local timezone");
    expect(text).toContain("Create 'Pet Care' category");
    // Must NEVER auto-create category or auto-apply on render
    expect(onCreateCategory).not.toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();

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

    act(() => {
      buttons()
        .find((b) => b.textContent?.includes(t.useTheseDetails))
        ?.click();
    });
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 190,
        currency: "THB",
        merchantAsNote: "7-Eleven",
        categoryId: "cat-new",
      }),
    );

    // Fuzzy EN -> TH match picks existing category chip directly
    act(() => {
      root.render(
        React.createElement(SlipPreviewSheet, {
          visible: true,
          analysis: { ...analysis, category_suggestion: "Food" },
          categories: [
            {
              id: "c1",
              user_id: "u1",
              name: "อาหาร",
              type: "expense",
              icon: "coffee",
            },
          ],
          theme: LIGHT_THEME,
          t,
          onApply,
          onEditManually: jest.fn(),
          onRetry: jest.fn(),
          onCancel: jest.fn(),
          onCreateCategory,
        }),
      );
    });
    expect(container.textContent).toContain("อาหาร");
    expect(container.textContent).not.toContain("Create 'Food' category");
    act(() => root.unmount());
  });

  it("TransactionFormModal shows Scan slip only in personal create mode and hides it in recurringMode/tripMode", () => {
    const onScanSlip = jest.fn();
    const container = document.createElement("div");
    const root = createRoot(container);

    // 1. Personal mode -> shows Scan slip button
    act(() => {
      root.render(
        React.createElement(TransactionFormModal, {
          visible: true,
          editing: null,
          categories: [],
          baseCurrency: "THB",
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
          onSubmit: jest.fn(async () => true),
          onScanSlip,
        }),
      );
    });
    expect(container.textContent).toContain(t.scanSlip);

    // 2. Recurring mode -> hides Scan slip
    act(() => {
      root.render(
        React.createElement(TransactionFormModal, {
          visible: true,
          editing: null,
          categories: [],
          baseCurrency: "THB",
          recurringMode: true,
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
          onSubmitRecurring: jest.fn(async () => true),
          onScanSlip,
        }),
      );
    });
    expect(container.textContent).not.toContain(t.scanSlip);

    // 3. Trip mode active -> shows Scan slip (trip); ended trip -> hides Scan slip
    act(() => {
      root.render(
        React.createElement(TransactionFormModal, {
          visible: true,
          editing: null,
          categories: [],
          baseCurrency: "THB",
          tripMode: true,
          tripEnded: false,
          tripName: "Kyoto",
          tripBaseCurrency: "JPY",
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
          onSubmitTrip: jest.fn(async () => true),
          onScanSlip,
        }),
      );
    });
    expect(container.textContent).toContain(t.scanSlipTrip);
    expect(container.textContent).not.toContain(t.slipPersonalOnlyNote);

    act(() => {
      root.render(
        React.createElement(TransactionFormModal, {
          visible: true,
          editing: null,
          categories: [],
          baseCurrency: "THB",
          tripMode: true,
          tripEnded: true,
          tripName: "Kyoto",
          tripBaseCurrency: "JPY",
          theme: LIGHT_THEME,
          t,
          onClose: jest.fn(),
          onSubmitTrip: jest.fn(async () => true),
          onScanSlip,
        }),
      );
    });
    expect(container.textContent).not.toContain(t.scanSlipTrip);
    act(() => root.unmount());
  });

  it("SlipPreviewSheet trip mode renders Paid by picker, prefills matching email, and maps trip_category_suggestion", async () => {
    const onApply = jest.fn();
    const onCreateCategory = jest.fn(async () => true);
    const analysis: SlipAnalysis = {
      amount: 3200,
      currency: "JPY",
      date: "2026-12-17",
      merchant: "Shinkansen",
      type: "expense",
      category_suggestion: "Travel",
      trip_category_suggestion: "Transport",
      suggested_paid_by_email: "bob@example.com",
      confidence: {
        amount: 0.96,
        date: 0.9,
        merchant: 0.85,
        type: 0.99,
        suggested_paid_by_email: 0.9,
      },
      raw_text: "JR 3200 JPY",
      warnings: [],
    };
    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(SlipPreviewSheet, {
          visible: true,
          analysis,
          categories: [
            {
              id: "c-tr",
              user_id: "owner",
              name: "ขนส่ง",
              type: "expense",
              icon: "truck",
            },
          ],
          tripMode: true,
          tripMembers: [
            {
              id: "m1",
              trip_id: "t1",
              user_id: "u-alice",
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
              user_id: "u-bob",
              role: "member",
              status: "accepted",
              invited_by_user_id: "u-alice",
              invited_email: "bob@example.com",
              display_name: "Bob",
              joined_at: "2026-12-01",
            },
          ],
          recorderUserId: "u-alice",
          theme: LIGHT_THEME,
          t,
          onApply,
          onEditManually: jest.fn(),
          onRetry: jest.fn(),
          onCancel: jest.fn(),
          onCreateCategory,
        }),
      );
    });

    const text = container.textContent ?? "";
    expect(text).toContain(t.paidByLabel);
    expect(text).toContain(t.suggestedPayerLabel);
    expect(text).toContain(t.tripCategoryLabel);
    expect(text).toContain("ขนส่ง");
    expect(onCreateCategory).not.toHaveBeenCalled();

    const useBtn = Array.from(
      container.querySelectorAll('button, [role="button"]'),
    ).find((b) => b.textContent?.includes(t.useTheseDetails)) as HTMLElement;
    act(() => {
      useBtn.click();
    });
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 3200,
        currency: "JPY",
        paidByUserId: "u-bob",
        tripCategorySuggestion: "Transport",
        categoryId: "c-tr",
      }),
    );

    // Unmatched trip_category_suggestion offers explicit Create button (no auto-create)
    act(() => {
      root.render(
        React.createElement(SlipPreviewSheet, {
          visible: true,
          analysis: { ...analysis, trip_category_suggestion: "Souvenirs" },
          categories: [],
          tripMode: true,
          tripMembers: [],
          recorderUserId: "u-alice",
          theme: LIGHT_THEME,
          t,
          onApply,
          onEditManually: jest.fn(),
          onRetry: jest.fn(),
          onCancel: jest.fn(),
          onCreateCategory,
        }),
      );
    });
    expect(container.textContent).toContain("Create 'Souvenirs' category");
    expect(onCreateCategory).not.toHaveBeenCalled();
    act(() => root.unmount());
  });

  it("provides complete EN and TH translations for all Slip AI keys", () => {
    const en = getTranslations("en");
    const th = getTranslations("th");
    const keys: (keyof typeof en)[] = [
      "scanSlip",
      "takePhoto",
      "chooseFromGallery",
      "chooseSlipImage",
      "analyzeLabel",
      "analyzingLabel",
      "enterManually",
      "slipConsentTitle",
      "slipConsentAccept",
      "slipConsentDecline",
      "learnMore",
      "slipAi",
      "slipStatusOn",
      "slipStatusOff",
      "slipStatusNotSet",
      "slipOffManualNote",
      "enableSlipAi",
      "checkThis",
      "useTheseDetails",
      "editManually",
      "retryAnalysis",
      "slipUnavailableManual",
      "slipRateLimited",
      "slipNeedsConnection",
      "slipPrivacyInlineNotice",
      "slipPersonalOnlyNote",
      "createCategoryTemplate",
      "noAmountDetected",
      "slipPrivacyTitle",
      "slipPreviewTitle",
      "slipConsentPoint1",
      "slipConsentPoint2",
      "slipConsentPoint3",
      "slipConsentPoint4",
      "slipPrivacySettingsHint",
      "slipGoogleTermsLabel",
      "slipManageAction",
      "slipWarningsTitle",
      "slipMerchantNoteLabel",
      "slipAnalyzedByTemplate",
      "slipCachedTag",
      "slipSettingsPoweredBy",
      "slipRetryCountdownTemplate",
      "slipNeedsCheckA11y",
      "slipPrivacyNoticeLink",
      "scanSlipTrip",
      "suggestedPayerLabel",
      "tripCategoryLabel",
      "slipAvailableInTrips",
      "docTypeAuto",
      "docTypeSlip",
      "docTypeReceipt",
      "scanSlipOrReceipt",
      "subtotalLabel",
      "taxLabel",
      "taxIncludedBadge",
      "lineItemsLabel",
      "lineItemsCountTemplate",
      "includeItemsInNote",
      "receiptNumberLabel",
      "merchantAddressLabel",
      "documentTypeLabel",
      "detectedAsReceipt",
      "detectedAsBankSlip",
      "scanSlipTrip",
      "suggestedPayerLabel",
      "tripCategoryLabel",
      "slipAvailableInTrips",
      "docTypeAuto",
      "docTypeSlip",
      "docTypeReceipt",
      "scanSlipOrReceipt",
      "subtotalLabel",
      "taxLabel",
      "taxIncludedBadge",
      "lineItemsLabel",
      "lineItemsCountTemplate",
      "includeItemsInNote",
      "receiptNumberLabel",
      "merchantAddressLabel",
      "documentTypeLabel",
      "detectedAsReceipt",
      "detectedAsBankSlip",
    ];
    for (const k of keys) {
      expect(typeof en[k]).toBe("string");
      expect(en[k].length).toBeGreaterThan(0);
      expect(typeof th[k]).toBe("string");
      expect(th[k].length).toBeGreaterThan(0);
    }
  });

  it("renders usage transparency footer, cached tag, low-confidence a11y labels, rate-limit countdown, offline/disabled guards, and BottomSheet header role", () => {
    const analysis: SlipAnalysis = {
      amount: 190,
      currency: "THB",
      date: "2026-12-17",
      merchant: "7-Eleven",
      type: "expense",
      category_suggestion: "Food",
      confidence: { amount: 0.5, date: 0.9, merchant: 0.4, type: 0.9 },
      raw_text: "7-Eleven 190",
      warnings: [],
    };
    const container = document.createElement("div");
    const root = createRoot(container);

    // 1. SlipPreviewSheet usage footer + cached badge + low-confidence a11y props
    act(() => {
      root.render(
        React.createElement(SlipPreviewSheet, {
          visible: true,
          analysis,
          model: "gemini-3.8-flash",
          cached: true,
          categories: [],
          theme: LIGHT_THEME,
          t,
          onApply: jest.fn(),
          onEditManually: jest.fn(),
          onRetry: jest.fn(),
          onCancel: jest.fn(),
        }),
      );
    });
    expect(container.textContent).toContain(
      "Analyzed by Google Gemini (Free Tier) · gemini-3.8-flash",
    );
    expect(container.textContent).toContain(t.slipCachedTag);
    const inputs = Array.from(container.querySelectorAll("input"));
    expect(
      inputs.some((el) =>
        (el.getAttribute("aria-label") || "").includes(t.slipNeedsCheckA11y),
      ),
    ).toBe(true);

    // 2. SlipCaptureSheet rate-limit countdown & disabled-feature hiding Analyze
    const baseVm: SlipCaptureViewModel = {
      step: "picking",
      consentState: "accepted",
      consentSheetOpen: false,
      privacyNoticeOpen: false,
      declinedManualNotice: false,
      isOnline: true,
      serviceDisabled: false,
      rateLimitRemainingSec: 125,
      lastErrorCode: "rate_limited",
      documentType: "auto",
      selectedImage: { name: "slip.jpg", mimeType: "image/jpeg" },
      result: null,
      error: t.slipRateLimited,
      openCapture: jest.fn(async () => {}),
      openConsentSheet: jest.fn(),
      closeConsentSheet: jest.fn(),
      openPrivacyNotice: jest.fn(),
      closePrivacyNotice: jest.fn(),
      clearDeclinedNotice: jest.fn(),
      setDocumentType: jest.fn(),
      pickFromCamera: jest.fn(async () => null),
      pickFromGallery: jest.fn(async () => null),
      setSelectedImage: jest.fn(),
      acceptConsent: jest.fn(async () => {}),
      declineConsent: jest.fn(async () => {}),
      analyze: jest.fn(async () => false),
      retry: jest.fn(async () => false),
      reset: jest.fn(),
      enterManually: jest.fn(),
      applyToTransactionForm: jest.fn(() => null),
    };
    act(() => {
      root.render(
        React.createElement(SlipCaptureSheet, {
          vm: baseVm,
          theme: LIGHT_THEME,
          t,
        }),
      );
    });
    expect(container.textContent).toContain("Try again in 02:05");
    expect(container.textContent).toContain(t.enterManually);
    const analyzeBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.includes(t.analyzeLabel),
    );
    expect(analyzeBtn?.disabled).toBe(true);

    // When SLIP_AI_ENABLED=false (503), Analyze button is hidden while Enter manually remains
    act(() => {
      root.render(
        React.createElement(SlipCaptureSheet, {
          vm: {
            ...baseVm,
            serviceDisabled: true,
            rateLimitRemainingSec: 0,
            error: t.slipUnavailableManual,
          },
          theme: LIGHT_THEME,
          t,
        }),
      );
    });
    expect(container.textContent).toContain(t.slipUnavailableManual);
    expect(container.textContent).not.toContain(t.analyzeLabel);
    expect(container.textContent).toContain(t.enterManually);

    // 3. Real BottomSheet renders title with accessibilityRole="header"
    const { BottomSheet: RealBottomSheet } =
      jest.requireActual("../BottomSheet");
    act(() => {
      root.render(
        React.createElement(
          RealBottomSheet,
          {
            visible: true,
            title: t.slipConsentTitle,
            theme: LIGHT_THEME,
            onClose: jest.fn(),
          },
          React.createElement("div", null, "body"),
        ),
      );
    });
    expect(container.textContent).toContain(t.slipConsentTitle);
    const header = container.querySelector('[role="header"]');
    expect(header?.textContent).toBe(t.slipConsentTitle);
    act(() => root.unmount());
  });

  it("renders SlipCaptureSheet document_type chips and SlipPreviewSheet receipt layout (including items-in-note opt-in, truncation, and trip paid_by)", () => {
    const setDocumentType = jest.fn();
    const captureVm: SlipCaptureViewModel = {
      step: "picking",
      consentState: "accepted",
      consentSheetOpen: false,
      privacyNoticeOpen: false,
      declinedManualNotice: false,
      isOnline: true,
      serviceDisabled: false,
      rateLimitRemainingSec: 0,
      lastErrorCode: null,
      documentType: "auto",
      selectedImage: null,
      result: null,
      error: null,
      openCapture: jest.fn(async () => {}),
      openConsentSheet: jest.fn(),
      closeConsentSheet: jest.fn(),
      openPrivacyNotice: jest.fn(),
      closePrivacyNotice: jest.fn(),
      clearDeclinedNotice: jest.fn(),
      setDocumentType,
      pickFromCamera: jest.fn(async () => null),
      pickFromGallery: jest.fn(async () => null),
      setSelectedImage: jest.fn(),
      acceptConsent: jest.fn(async () => {}),
      declineConsent: jest.fn(async () => {}),
      analyze: jest.fn(async () => false),
      retry: jest.fn(async () => false),
      reset: jest.fn(),
      enterManually: jest.fn(),
      applyToTransactionForm: jest.fn(() => null),
    };

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(SlipCaptureSheet, {
          vm: captureVm,
          theme: LIGHT_THEME,
          t,
        }),
      );
    });
    expect(container.textContent).toContain(t.scanSlipOrReceipt);
    expect(container.textContent).toContain(t.docTypeAuto);
    expect(container.textContent).toContain(t.docTypeSlip);
    expect(container.textContent).toContain(t.docTypeReceipt);

    const receiptChip = Array.from(
      container.querySelectorAll('button, [role="button"]'),
    ).find((b) => b.textContent?.trim() === t.docTypeReceipt) as HTMLElement;
    act(() => {
      receiptChip.click();
    });
    expect(setDocumentType).toHaveBeenCalledWith("receipt");

    // Receipt preview with subtotal, tax_included, items, low confidence, and trip paid_by
    const longItem = "Artisan Cold Brew Coffee Seasonal Blend";
    const receiptAnalysis: SlipAnalysis = {
      document_type: "receipt",
      amount: 642.0,
      currency: "THB",
      date: "2026-12-17",
      merchant: "Roast BKK",
      type: "expense",
      category_suggestion: "Food",
      trip_category_suggestion: "Food",
      suggested_paid_by_email: "bob@example.com",
      confidence: {
        amount: 0.62,
        date: 0.95,
        merchant: 0.9,
        type: 0.99,
      },
      raw_text: "ROAST BKK 642.00",
      warnings: [],
      receipt: {
        subtotal: 600.0,
        tax: 42.0,
        tax_included: true,
        line_items: [
          { name: `${longItem} #1`, qty: 2, unit_price: 150, line_total: 300 },
          { name: `${longItem} #2`, qty: 1, unit_price: 150, line_total: 150 },
          { name: `${longItem} #3`, qty: 1, unit_price: 150, line_total: 150 },
          { name: `${longItem} #4`, qty: 1, unit_price: 42, line_total: 42 },
        ],
        merchant_address: "The Commons Thonglor",
        receipt_number: "INV-2026-77",
      },
    };

    const onApply = jest.fn();
    act(() => {
      root.render(
        React.createElement(SlipPreviewSheet, {
          visible: true,
          analysis: receiptAnalysis,
          model: "gemini-3.5-flash-lite",
          categories: [
            {
              id: "c1",
              user_id: "u1",
              name: "Food",
              type: "expense",
              icon: "coffee",
            },
          ],
          tripMode: true,
          tripMembers: [
            {
              id: "m1",
              trip_id: "t1",
              user_id: "u-alice",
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
              user_id: "u-bob",
              role: "member",
              status: "accepted",
              invited_by_user_id: "u-alice",
              invited_email: "bob@example.com",
              display_name: "Bob",
              joined_at: "2026-12-01",
            },
          ],
          recorderUserId: "u-alice",
          theme: LIGHT_THEME,
          t,
          onApply,
          onEditManually: jest.fn(),
          onRetry: jest.fn(),
          onCancel: jest.fn(),
        }),
      );
    });

    const text = container.textContent ?? "";
    expect(text).toContain(t.detectedAsReceipt);
    expect(text).toContain(t.subtotalLabel);
    expect(text).toContain(t.taxLabel);
    expect(text).toContain(t.taxIncludedBadge);
    expect(text).toContain("INV-2026-77");
    expect(text).toContain("The Commons Thonglor");
    expect(text).toContain(t.checkThis);
    expect(text).toContain("4 items");
    expect(text).toContain(`${longItem} #1`);
    expect(onApply).not.toHaveBeenCalled();

    // Default apply -> Include items in note is OFF -> note is merchant only, type expense, paid_by Bob
    const findBtn = (needle: string) =>
      Array.from(container.querySelectorAll('button, [role="button"]')).find(
        (b) => b.textContent?.includes(needle),
      ) as HTMLElement;

    act(() => {
      findBtn(t.useTheseDetails).click();
    });
    expect(onApply).toHaveBeenLastCalledWith(
      expect.objectContaining({
        documentType: "receipt",
        amount: 642,
        type: "expense",
        merchantAsNote: "Roast BKK",
        paidByUserId: "u-bob",
        categoryId: "c1",
      }),
    );

    // Toggle "Include items in note" ON -> truncates long summary with …
    act(() => {
      findBtn(t.includeItemsInNote).click();
    });
    act(() => {
      findBtn(t.useTheseDetails).click();
    });
    const lastApplied = onApply.mock.calls[1][0];
    expect(lastApplied.merchantAsNote).toContain("Roast BKK:");
    expect(lastApplied.merchantAsNote.endsWith("…")).toBe(true);
    expect(lastApplied.merchantAsNote.length).toBeLessThanOrEqual(180);
    expect(window.localStorage.getItem("cc_offline_queue")).toBeNull();
    act(() => root.unmount());
  });

  it("renders SlipCaptureSheet document_type chips and SlipPreviewSheet receipt layout (including items-in-note opt-in, truncation, and trip paid_by)", () => {
    const setDocumentType = jest.fn();
    const captureVm: SlipCaptureViewModel = {
      step: "picking",
      consentState: "accepted",
      consentSheetOpen: false,
      privacyNoticeOpen: false,
      declinedManualNotice: false,
      isOnline: true,
      serviceDisabled: false,
      rateLimitRemainingSec: 0,
      lastErrorCode: null,
      documentType: "auto",
      selectedImage: null,
      result: null,
      error: null,
      openCapture: jest.fn(async () => {}),
      openConsentSheet: jest.fn(),
      closeConsentSheet: jest.fn(),
      openPrivacyNotice: jest.fn(),
      closePrivacyNotice: jest.fn(),
      clearDeclinedNotice: jest.fn(),
      setDocumentType,
      pickFromCamera: jest.fn(async () => null),
      pickFromGallery: jest.fn(async () => null),
      setSelectedImage: jest.fn(),
      acceptConsent: jest.fn(async () => {}),
      declineConsent: jest.fn(async () => {}),
      analyze: jest.fn(async () => false),
      retry: jest.fn(async () => false),
      reset: jest.fn(),
      enterManually: jest.fn(),
      applyToTransactionForm: jest.fn(() => null),
    };

    const container = document.createElement("div");
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(SlipCaptureSheet, {
          vm: captureVm,
          theme: LIGHT_THEME,
          t,
        }),
      );
    });
    expect(container.textContent).toContain(t.scanSlipOrReceipt);
    expect(container.textContent).toContain(t.docTypeAuto);
    expect(container.textContent).toContain(t.docTypeSlip);
    expect(container.textContent).toContain(t.docTypeReceipt);

    const receiptChip = Array.from(
      container.querySelectorAll('button, [role="button"]'),
    ).find((b) => b.textContent?.trim() === t.docTypeReceipt) as HTMLElement;
    act(() => {
      receiptChip.click();
    });
    expect(setDocumentType).toHaveBeenCalledWith("receipt");

    // Receipt preview with subtotal, tax_included, items, low confidence, and trip paid_by
    const longItem = "Artisan Cold Brew Coffee Seasonal Blend";
    const receiptAnalysis: SlipAnalysis = {
      document_type: "receipt",
      amount: 642.0,
      currency: "THB",
      date: "2026-12-17",
      merchant: "Roast BKK",
      type: "expense",
      category_suggestion: "Food",
      trip_category_suggestion: "Food",
      suggested_paid_by_email: "bob@example.com",
      confidence: {
        amount: 0.62,
        date: 0.95,
        merchant: 0.9,
        type: 0.99,
      },
      raw_text: "ROAST BKK 642.00",
      warnings: [],
      receipt: {
        subtotal: 600.0,
        tax: 42.0,
        tax_included: true,
        line_items: [
          { name: `${longItem} #1`, qty: 2, unit_price: 150, line_total: 300 },
          { name: `${longItem} #2`, qty: 1, unit_price: 150, line_total: 150 },
          { name: `${longItem} #3`, qty: 1, unit_price: 150, line_total: 150 },
          { name: `${longItem} #4`, qty: 1, unit_price: 42, line_total: 42 },
        ],
        merchant_address: "The Commons Thonglor",
        receipt_number: "INV-2026-77",
      },
    };

    const onApply = jest.fn();
    act(() => {
      root.render(
        React.createElement(SlipPreviewSheet, {
          visible: true,
          analysis: receiptAnalysis,
          model: "gemini-3.5-flash-lite",
          categories: [
            {
              id: "c1",
              user_id: "u1",
              name: "Food",
              type: "expense",
              icon: "coffee",
            },
          ],
          tripMode: true,
          tripMembers: [
            {
              id: "m1",
              trip_id: "t1",
              user_id: "u-alice",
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
              user_id: "u-bob",
              role: "member",
              status: "accepted",
              invited_by_user_id: "u-alice",
              invited_email: "bob@example.com",
              display_name: "Bob",
              joined_at: "2026-12-01",
            },
          ],
          recorderUserId: "u-alice",
          theme: LIGHT_THEME,
          t,
          onApply,
          onEditManually: jest.fn(),
          onRetry: jest.fn(),
          onCancel: jest.fn(),
        }),
      );
    });

    const text = container.textContent ?? "";
    expect(text).toContain(t.detectedAsReceipt);
    expect(text).toContain(t.subtotalLabel);
    expect(text).toContain(t.taxLabel);
    expect(text).toContain(t.taxIncludedBadge);
    expect(text).toContain("INV-2026-77");
    expect(text).toContain("The Commons Thonglor");
    expect(text).toContain(t.checkThis);
    expect(text).toContain("4 items");
    expect(text).toContain(`${longItem} #1`);
    expect(onApply).not.toHaveBeenCalled();

    // Default apply -> Include items in note is OFF -> note is merchant only, type expense, paid_by Bob
    const findBtn = (needle: string) =>
      Array.from(container.querySelectorAll('button, [role="button"]')).find(
        (b) => b.textContent?.includes(needle),
      ) as HTMLElement;

    act(() => {
      findBtn(t.useTheseDetails).click();
    });
    expect(onApply).toHaveBeenLastCalledWith(
      expect.objectContaining({
        documentType: "receipt",
        amount: 642,
        type: "expense",
        merchantAsNote: "Roast BKK",
        paidByUserId: "u-bob",
        categoryId: "c1",
      }),
    );

    // Toggle "Include items in note" ON -> truncates long summary with …
    act(() => {
      findBtn(t.includeItemsInNote).click();
    });
    act(() => {
      findBtn(t.useTheseDetails).click();
    });
    const lastApplied = onApply.mock.calls[1][0];
    expect(lastApplied.merchantAsNote).toContain("Roast BKK:");
    expect(lastApplied.merchantAsNote.endsWith("…")).toBe(true);
    expect(lastApplied.merchantAsNote.length).toBeLessThanOrEqual(180);
    expect(window.localStorage.getItem("cc_offline_queue")).toBeNull();
    act(() => root.unmount());
  });
});
