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

    // 3. Trip mode -> hides Scan slip and shows personal-only note
    act(() => {
      root.render(
        React.createElement(TransactionFormModal, {
          visible: true,
          editing: null,
          categories: [],
          baseCurrency: "THB",
          tripMode: true,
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
    expect(container.textContent).not.toContain(t.scanSlip);
    expect(container.textContent).toContain(t.slipPersonalOnlyNote);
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
      selectedImage: { name: "slip.jpg", mimeType: "image/jpeg" },
      result: null,
      error: t.slipRateLimited,
      openCapture: jest.fn(async () => {}),
      openConsentSheet: jest.fn(),
      closeConsentSheet: jest.fn(),
      openPrivacyNotice: jest.fn(),
      closePrivacyNotice: jest.fn(),
      clearDeclinedNotice: jest.fn(),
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
    const { BottomSheet: RealBottomSheet } = jest.requireActual("../BottomSheet");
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
});
