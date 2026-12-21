import React, { act } from "react";
import { createRoot } from "react-dom/client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as apiClient from "../../services/apiClient";
import { ApiHttpError } from "../../services/apiClient";
import {
  SLIP_CONSENT_STORAGE_KEY,
  SLIP_CONSENT_VERSION,
  SLIP_RATE_LIMIT_STORAGE_KEY,
  slipConsentService,
} from "../../services/slipConsentService";
import { SlipApiError, slipService } from "../../services/slipService";
import type { SlipAnalyzeResponseDTO, SlipImageAsset } from "../../types/slip";
import { getTranslations } from "../../utils/i18n";
import {
  useSlipCapture,
  type SlipCaptureViewModel,
  type UseSlipCaptureOptions,
} from "../useSlipCapture";
import { resolveSlipDraft } from "../useTransactionForm";

const SAMPLE_IMAGE: SlipImageAsset = {
  name: "kbank-slip.jpg",
  mimeType: "image/jpeg",
  size: 12000,
  uri: "file:///tmp/kbank-slip.jpg",
  width: 800,
  height: 1200,
};

const SAMPLE_RESPONSE: SlipAnalyzeResponseDTO = {
  analysis: {
    amount: 245.5,
    currency: "THB",
    date: "2026-12-17",
    merchant: "CHONGDEE TEAHOUSE",
    type: "expense",
    category_suggestion: "Food",
    confidence: {
      amount: 0.96,
      date: 0.91,
      merchant: 0.88,
      type: 0.99,
    },
    raw_text: "KBank 245.50 THB CHONGDEE TEAHOUSE",
    warnings: [],
  },
  provider: "gemini",
  model: "gemini-3.8-flash",
  cached: false,
};

function mountSlipHook(options: UseSlipCaptureOptions = {}) {
  const t = getTranslations("en");
  let latest!: SlipCaptureViewModel;

  function Harness(props: { opts: UseSlipCaptureOptions }) {
    latest = useSlipCapture(t, props.opts);
    return null;
  }

  const container = document.createElement("div");
  const root = createRoot(container);
  act(() => {
    root.render(React.createElement(Harness, { opts: options }));
  });

  return {
    get: () => latest,
    t,
    unmount: () => act(() => root.unmount()),
  };
}

describe("slipConsentService, slipService & useSlipCapture", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("persists consent with version and returns unset on version mismatch", async () => {
    expect(await slipConsentService.getConsent()).toBe("unset");

    await slipConsentService.setConsent("accepted");
    expect(await slipConsentService.getConsent()).toBe("accepted");

    await slipConsentService.setConsent("declined");
    expect(await slipConsentService.getConsent()).toBe("declined");

    // Simulate older notice version -> must return unset to re-prompt
    window.localStorage.setItem(
      SLIP_CONSENT_STORAGE_KEY,
      JSON.stringify({
        state: "accepted",
        version: SLIP_CONSENT_VERSION - 1,
        updatedAt: "2025-01-01T00:00:00Z",
      }),
    );
    expect(await slipConsentService.getConsent()).toBe("unset");

    await slipConsentService.clearConsent();
    expect(await slipConsentService.getConsent()).toBe("unset");
  });

  it("sends only image + tz_offset in multipart form and maps 400/429/502/503/offline errors", async () => {
    let capturedForm: FormData | null = null;
    const multipartSpy = jest
      .spyOn(apiClient, "apiRequestMultipart")
      .mockImplementation(async (_path, form) => {
        capturedForm = form;
        return SAMPLE_RESPONSE;
      });

    const blob = new Blob(["jpeg-bytes"], { type: "image/jpeg" });
    const res = await slipService.analyzeSlip(
      { name: "slip.jpg", mimeType: "image/jpeg", file: blob },
      "image/jpeg",
      420,
    );
    expect(res.analysis.amount).toBe(245.5);
    expect(multipartSpy).toHaveBeenCalledWith(
      "/api/v1/slips/analyze",
      expect.any(FormData),
    );
    const keys = Array.from(
      (capturedForm as unknown as FormData).keys(),
    ).sort();
    expect(keys).toEqual(["image", "tz_offset"]);
    expect((capturedForm as unknown as FormData).get("tz_offset")).toBe("420");

    for (const [status, expectedCode] of [
      [400, "invalid_image"],
      [429, "rate_limited"],
      [502, "unavailable"],
      [503, "disabled"],
      [0, "offline"],
    ] as const) {
      multipartSpy.mockRejectedValueOnce(new ApiHttpError(status, "err"));
      await expect(
        slipService.analyzeSlip(
          { name: "slip.jpg", mimeType: "image/jpeg", file: blob },
          "image/jpeg",
          0,
        ),
      ).rejects.toMatchObject({ name: "SlipApiError", code: expectedCode });
    }
  });

  it("drives consent unset -> consent -> accept -> analyze -> preview -> apply without auto-submitting", async () => {
    const downscaleSpy = jest
      .spyOn(slipService, "downscaleImage")
      .mockResolvedValue(SAMPLE_IMAGE);
    const analyzeSpy = jest
      .spyOn(slipService, "analyzeSlip")
      .mockResolvedValue(SAMPLE_RESPONSE);

    const h = mountSlipHook({ online: true });
    await act(async () => {
      await h.get().openCapture();
    });
    expect(h.get().step).toBe("picking");

    // First analyze when consent is unset opens consent sheet and does NOT call service yet.
    await act(async () => {
      await h.get().analyze(SAMPLE_IMAGE);
    });
    expect(h.get().step).toBe("consent");
    expect(h.get().consentSheetOpen).toBe(true);
    expect(analyzeSpy).not.toHaveBeenCalled();

    // Accepting consent persists consent and runs analysis on pending image.
    await act(async () => {
      await h.get().acceptConsent();
    });
    expect(h.get().consentState).toBe("accepted");
    expect(downscaleSpy).toHaveBeenCalledWith(SAMPLE_IMAGE);
    expect(analyzeSpy).toHaveBeenCalledTimes(1);
    expect(h.get().step).toBe("preview");
    expect(h.get().result?.analysis.merchant).toBe("CHONGDEE TEAHOUSE");

    // Retry re-analyzes the same image.
    await act(async () => {
      await h.get().retry();
    });
    expect(analyzeSpy).toHaveBeenCalledTimes(2);

    // Apply returns transaction draft and marks step done.
    let draft: ReturnType<SlipCaptureViewModel["applyToTransactionForm"]> =
      null;
    act(() => {
      draft = h.get().applyToTransactionForm();
    });
    expect(draft).toMatchObject({
      amount: 245.5,
      currency: "THB",
      date: "2026-12-17",
      merchantAsNote: "CHONGDEE TEAHOUSE",
      type: "expense",
      categorySuggestion: "Food",
    });
    expect(h.get().step).toBe("done");
    h.unmount();
  });

  it("routes declined consent straight to manual fallback and never calls slipService", async () => {
    const analyzeSpy = jest.spyOn(slipService, "analyzeSlip");
    const onFallback = jest.fn();

    const h = mountSlipHook({ online: true, onFallbackToManual: onFallback });
    await act(async () => {
      await h.get().openCapture();
      await h.get().analyze(SAMPLE_IMAGE);
    });
    expect(h.get().step).toBe("consent");

    await act(async () => {
      await h.get().declineConsent();
    });
    expect(h.get().consentState).toBe("declined");
    expect(h.get().declinedManualNotice).toBe(true);
    expect(h.get().step).toBe("idle");
    expect(onFallback).toHaveBeenCalledWith("declined");
    expect(analyzeSpy).not.toHaveBeenCalled();

    // Subsequent openCapture immediately routes to manual while declined.
    onFallback.mockClear();
    await act(async () => {
      await h.get().openCapture();
    });
    expect(onFallback).toHaveBeenCalledWith("declined");
    expect(analyzeSpy).not.toHaveBeenCalled();
    h.unmount();
  });

  it("blocks analyze offline and maps 429 / 502 / 503 errors to user-facing copy", async () => {
    await slipConsentService.setConsent("accepted");
    const analyzeSpy = jest.spyOn(slipService, "analyzeSlip");
    jest.spyOn(slipService, "downscaleImage").mockResolvedValue(SAMPLE_IMAGE);

    const hOffline = mountSlipHook({ online: false });
    await act(async () => {
      await hOffline.get().analyze(SAMPLE_IMAGE);
    });
    expect(hOffline.get().step).toBe("error");
    expect(hOffline.get().error).toBe(hOffline.t.slipNeedsConnection);
    expect(analyzeSpy).not.toHaveBeenCalled();
    hOffline.unmount();

    const hOnline = mountSlipHook({ online: true });
    analyzeSpy.mockRejectedValueOnce(new SlipApiError("unavailable", 502));
    await act(async () => {
      await hOnline.get().analyze(SAMPLE_IMAGE);
    });
    expect(hOnline.get().error).toBe(hOnline.t.slipUnavailableManual);

    analyzeSpy.mockRejectedValueOnce(new SlipApiError("disabled", 503));
    await act(async () => {
      await hOnline.get().analyze(SAMPLE_IMAGE);
    });
    expect(hOnline.get().error).toBe(hOnline.t.slipUnavailableManual);

    analyzeSpy.mockRejectedValueOnce(
      new SlipApiError("rate_limited", 429, "limit", 60),
    );
    await act(async () => {
      await hOnline.get().analyze(SAMPLE_IMAGE);
    });
    expect(hOnline.get().error).toBe(hOnline.t.slipRateLimited);
    hOnline.unmount();
  });

  it("resolves slip draft category fuzzy match (EN->TH) or leaves unmatched suggestion", () => {
    const draft = {
      amount: 120,
      currency: "THB",
      date: "2026-12-17",
      merchantAsNote: "Cafe Amazon",
      type: "expense" as const,
      categorySuggestion: "Food",
      confidence: { amount: 0.9 },
      rawText: "Cafe Amazon 120",
    };

    const matched = resolveSlipDraft(draft, [
      {
        id: "c1",
        user_id: "u1",
        name: "อาหาร",
        type: "expense",
        icon: "coffee",
      },
    ]);
    expect(matched?.matchedCategory?.id).toBe("c1");
    expect(matched?.unmatchedSuggestion).toBe("");

    const unmatched = resolveSlipDraft(
      { ...draft, categorySuggestion: "Pet Care" },
      [
        {
          id: "c1",
          user_id: "u1",
          name: "Transport",
          type: "expense",
          icon: "truck",
        },
      ],
    );
    expect(unmatched?.matchedCategory).toBeNull();
    expect(unmatched?.unmatchedSuggestion).toBe("Pet Care");
  });

  it("persists 429 Retry-After countdown at cc_slip_rate_limit_v1 across reopen and clears when expired", async () => {
    jest.useFakeTimers();
    await slipConsentService.setConsent("accepted");
    jest.spyOn(slipService, "downscaleImage").mockResolvedValue(SAMPLE_IMAGE);
    jest
      .spyOn(slipService, "analyzeSlip")
      .mockRejectedValueOnce(
        new SlipApiError("rate_limited", 429, "limit", 120),
      );

    const h1 = mountSlipHook({ online: true, userId: "user-rl-1" });
    await act(async () => {
      await h1.get().analyze(SAMPLE_IMAGE);
    });
    expect(h1.get().rateLimitRemainingSec).toBe(120);
    expect(window.localStorage.getItem(SLIP_RATE_LIMIT_STORAGE_KEY)).toContain(
      "user-rl-1",
    );
    h1.unmount();

    const h2 = mountSlipHook({ online: true, userId: "user-rl-1" });
    await act(async () => {
      await h2.get().openCapture();
    });
    expect(h2.get().rateLimitRemainingSec).toBeGreaterThan(100);

    await act(async () => {
      jest.advanceTimersByTime(125_000);
      await Promise.resolve();
    });
    expect(h2.get().rateLimitRemainingSec).toBe(0);
    h2.unmount();
    jest.useRealTimers();
  });

  it("reuses downscaled image on mid-upload offline drop, never enqueues to cc_offline_queue, and flags 503 disabled", async () => {
    await slipConsentService.setConsent("accepted");
    const preparedImg: SlipImageAsset = {
      ...SAMPLE_IMAGE,
      name: "downscaled.jpg",
      size: 8000,
    };
    const downscaleSpy = jest
      .spyOn(slipService, "downscaleImage")
      .mockResolvedValue(preparedImg);
    const analyzeSpy = jest
      .spyOn(slipService, "analyzeSlip")
      .mockRejectedValueOnce(new SlipApiError("offline", 0, "dropped"))
      .mockResolvedValueOnce(SAMPLE_RESPONSE)
      .mockRejectedValueOnce(
        new SlipApiError("disabled", 503, "slip_ai_disabled"),
      );

    const h = mountSlipHook({ online: true, userId: "user-offline-check" });
    await act(async () => {
      await h.get().analyze(SAMPLE_IMAGE);
    });
    expect(h.get().lastErrorCode).toBe("offline");
    expect(h.get().error).toBe(h.t.slipNeedsConnection);
    expect(downscaleSpy).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem("cc_offline_queue")).toBeNull();
    expect(await AsyncStorage.getItem("cc_offline_queue")).toBeNull();

    await act(async () => {
      await h.get().retry();
    });
    expect(downscaleSpy).toHaveBeenCalledTimes(1);
    expect(analyzeSpy).toHaveBeenLastCalledWith(
      preparedImg,
      "image/jpeg",
      expect.any(Number),
      undefined,
      "auto",
    );
    expect(h.get().step).toBe("preview");

    await act(async () => {
      await h.get().analyze(SAMPLE_IMAGE);
    });
    expect(h.get().serviceDisabled).toBe(true);
    expect(h.get().error).toBe(h.t.slipUnavailableManual);
    h.unmount();
  });

  it("supports tripContext by sending trip_id, mapping 403/409 errors, and forwarding suggested payer/category into applyToTransactionForm", async () => {
    await slipConsentService.setConsent("accepted");
    jest.spyOn(slipService, "downscaleImage").mockResolvedValue(SAMPLE_IMAGE);
    const tripResp: SlipAnalyzeResponseDTO = {
      ...SAMPLE_RESPONSE,
      analysis: {
        ...SAMPLE_RESPONSE.analysis,
        currency: "JPY",
        category_suggestion: "Food",
        trip_category_suggestion: "Dining",
        suggested_paid_by_email: "alice@example.com",
      },
    };
    const analyzeSpy = jest
      .spyOn(slipService, "analyzeSlip")
      .mockResolvedValueOnce(tripResp)
      .mockRejectedValueOnce(new SlipApiError("forbidden", 403, "not member"))
      .mockRejectedValueOnce(new SlipApiError("trip_ended", 409, "trip ended"));

    const h = mountSlipHook({
      online: true,
      userId: "user-alice",
      tripContext: {
        tripId: "trip-kyoto",
        tripBaseCurrency: "JPY",
        tripCategoryNames: ["Dining", "Transport"],
        acceptedMemberEmails: ["alice@example.com", "bob@example.com"],
      },
    });

    await act(async () => {
      await h.get().analyze(SAMPLE_IMAGE);
    });
    expect(analyzeSpy).toHaveBeenCalledWith(
      SAMPLE_IMAGE,
      "image/jpeg",
      expect.any(Number),
      "trip-kyoto",
      "auto",
    );
    expect(h.get().step).toBe("preview");

    let draft: ReturnType<SlipCaptureViewModel["applyToTransactionForm"]> =
      null;
    act(() => {
      draft = h.get().applyToTransactionForm({ paidByUserId: "user-alice" });
    });
    expect(draft).toMatchObject({
      currency: "JPY",
      tripCategorySuggestion: "Dining",
      suggestedPaidByEmail: "alice@example.com",
      paidByUserId: "user-alice",
    });

    await act(async () => {
      await h.get().analyze(SAMPLE_IMAGE);
    });
    expect(h.get().error).toBe(h.t.notTripMember);

    await act(async () => {
      await h.get().analyze(SAMPLE_IMAGE);
    });
    expect(h.get().error).toBe(h.t.tripEndedNoNewTxn);
    expect(window.localStorage.getItem("cc_offline_queue")).toBeNull();
    h.unmount();
  });

  it("passes documentType (auto/slip/receipt) through useSlipCapture and slipService FormData", async () => {
    await slipConsentService.setConsent("accepted");
    jest.spyOn(slipService, "downscaleImage").mockResolvedValue(SAMPLE_IMAGE);
    let capturedForm: FormData | null = null;
    const multipartSpy = jest
      .spyOn(apiClient, "apiRequestMultipart")
      .mockImplementation(async (_path, form) => {
        capturedForm = form;
        return {
          ...SAMPLE_RESPONSE,
          analysis: {
            ...SAMPLE_RESPONSE.analysis,
            document_type: "receipt",
            type: "expense",
            receipt: {
              subtotal: 200,
              tax: 14,
              tax_included: false,
              line_items: [
                { name: "Matcha", qty: 2, unit_price: 100, line_total: 200 },
              ],
              merchant_address: "123 Sukhumvit",
              receipt_number: "R-001",
            },
          },
        };
      });

    const h = mountSlipHook({ online: true, userId: "u-doc-type" });
    expect(h.get().documentType).toBe("auto");

    act(() => {
      h.get().setDocumentType("receipt");
    });
    expect(h.get().documentType).toBe("receipt");

    const blob = new Blob(["jpg"], { type: "image/jpeg" });
    await act(async () => {
      await h.get().analyze({
        ...SAMPLE_IMAGE,
        file: blob,
      });
    });

    expect(multipartSpy).toHaveBeenCalledTimes(1);
    expect((capturedForm as unknown as FormData).get("document_type")).toBe(
      "receipt",
    );
    expect(h.get().result?.analysis.document_type).toBe("receipt");
    expect(window.localStorage.getItem("cc_offline_queue")).toBeNull();
    h.unmount();
  });

  it("handles app_screenshot preview_multi flow, toggle/edit, 409 duplicate mapping, single cache invalidation, and offline queue on mid-import drop", async () => {
    await slipConsentService.setConsent("accepted");
    const onImported = jest.fn();
    let capturedForm: FormData | null = null;
    jest
      .spyOn(apiClient, "apiRequestMultipart")
      .mockImplementation(async (_path, form) => {
        capturedForm = form;
        return {
          provider: "gemini",
          model: "gemini-3.5-flash-lite",
          cached: false,
          analysis: {
            document_type: "app_screenshot",
            source_app: "grab",
            screenshot_group_id: "grp-sha256",
            transactions: [
              {
                merchant: "Khao Man Gai",
                amount: 317,
                currency: "THB",
                date: "2026-12-06",
                type: "expense",
                category_suggestion: "food",
                source_app: "grab",
                source_order_id: "ORD-1",
                is_group_order: false,
                item_count: 2,
                note: "2 items",
                confidence: {
                  amount: 0.95,
                  date: 0.98,
                  merchant: 0.92,
                  category_suggestion: 0.85,
                },
              },
              {
                merchant: "Cafe Amazon",
                amount: 120,
                currency: "THB",
                date: "2026-12-07",
                type: "expense",
                category_suggestion: "food",
                source_app: "grab",
                source_order_id: "ORD-2",
                is_group_order: true,
                note: "1 item",
                confidence: {
                  amount: 0.55,
                  date: 0.9,
                  merchant: 0.6,
                  category_suggestion: 0.8,
                },
              },
              {
                merchant: "Tip to driver",
                amount: 20,
                currency: "THB",
                date: "2026-12-07",
                type: "expense",
                category_suggestion: "transport",
                source_app: "grab",
                source_order_id: null,
                is_group_order: false,
                note: "tip",
                confidence: {
                  amount: 0.99,
                  date: 0.99,
                  merchant: 0.99,
                  category_suggestion: 0.9,
                },
              },
            ],
            summary: {
              total_amount: 457,
              transaction_count: 3,
              date_range: ["2026-12-06", "2026-12-07"],
              warnings: ["Cafe Amazon partly cut off"],
            },
            raw_text: "grab history",
          },
        };
      });

    const apiSpy = jest
      .spyOn(apiClient, "apiRequest")
      .mockImplementationOnce(async (_path, init) => {
        const body = JSON.parse(String(init?.body || "{}"));
        expect(body.source_app).toBe("grab");
        expect(body.screenshot_group_id).toBe("grp-sha256");
        expect(body.source_order_id).toBe("ORD-1");
        expect(body.amount).toBe(350);
        return { id: "tx-1", user_id: "u-multi", ...body };
      })
      .mockImplementationOnce(async () => {
        throw new apiClient.ApiHttpError(409, "duplicate transaction");
      })
      .mockImplementationOnce(async (_path, init) => {
        const body = JSON.parse(String(init?.body || "{}"));
        expect(body.source_app).toBe("grab");
        expect(body.screenshot_group_id).toBe("grp-sha256");
        expect(body.is_group_order).toBeUndefined();
        // Simulate mid-import offline queue return
        return { id: "-1", user_id: "offline", ...body };
      });

    const h = mountSlipHook({
      online: true,
      userId: "u-multi",
      onImported,
      categories: [
        {
          id: "cat-food",
          user_id: "u-multi",
          name: "อาหาร",
          type: "expense",
          icon: "coffee",
        },
      ],
    });

    act(() => {
      h.get().setDocumentType("app_screenshot");
    });

    await act(async () => {
      const ok = await h.get().analyze({
        ...SAMPLE_IMAGE,
        file: new Blob(["png"], { type: "image/png" }),
      });
      expect(ok).toBe(true);
    });

    expect((capturedForm as unknown as FormData).get("document_type")).toBe(
      "app_screenshot",
    );
    expect(h.get().step).toBe("preview_multi");
    expect(h.get().multiItems).toHaveLength(3);
    expect(h.get().multiItems[0].categoryId).toBe("cat-food");
    expect(apiSpy).not.toHaveBeenCalled(); // never auto-submits

    act(() => {
      h.get().editTransaction(0, { amount: 350 });
      h.get().deselectAll();
      h.get().selectAll();
      h.get().toggleTransaction(2); // skip tip
      h.get().toggleTransaction(2); // re-select tip
    });

    let summary: any;
    await act(async () => {
      summary = await h.get().importSelected();
    });

    expect(apiSpy).toHaveBeenCalledTimes(3);
    expect(summary.imported).toBe(1);
    expect(summary.duplicates).toBe(1);
    expect(summary.queued).toBe(1);
    expect(summary.failed).toBe(0);
    expect(h.get().step).toBe("done_multi");
    expect(h.get().multiItems[0].importStatus).toBe("imported");
    expect(h.get().multiItems[1].importStatus).toBe("duplicate");
    expect(h.get().multiItems[2].importStatus).toBe("imported");
    expect(onImported).toHaveBeenCalledTimes(1); // invalidated once at end
    h.unmount();
  });

  it("maps empty app_screenshot transactions to no_transactions error", async () => {
    await slipConsentService.setConsent("accepted");
    jest.spyOn(apiClient, "apiRequestMultipart").mockResolvedValue({
      provider: "gemini",
      model: "gemini-3.5-flash-lite",
      cached: false,
      analysis: {
        document_type: "app_screenshot",
        source_app: "other",
        screenshot_group_id: "grp-empty",
        transactions: [],
        summary: {
          total_amount: 0,
          transaction_count: 0,
          date_range: [],
          warnings: [],
        },
        raw_text: "",
      },
    });
    const h = mountSlipHook({ online: true, userId: "u-empty" });
    await act(async () => {
      const ok = await h.get().analyze({
        ...SAMPLE_IMAGE,
        file: new Blob(["png"], { type: "image/png" }),
      });
      expect(ok).toBe(false);
    });
    expect(h.get().step).toBe("error");
    expect(h.get().lastErrorCode).toBe("no_transactions");
    expect(h.get().error).toBe(getTranslations("en").noTransactionsDetected);
    h.unmount();
  });

  it("maps HTTP 422 from /slips/analyze to no_transactions error", async () => {
    await slipConsentService.setConsent("accepted");
    jest
      .spyOn(apiClient, "apiRequestMultipart")
      .mockRejectedValue(
        new apiClient.ApiHttpError(422, "no transactions detected"),
      );
    const h = mountSlipHook({ online: true, userId: "u-422" });
    await act(async () => {
      const ok = await h.get().analyze({
        ...SAMPLE_IMAGE,
        file: new Blob(["png"], { type: "image/png" }),
      });
      expect(ok).toBe(false);
    });
    expect(h.get().lastErrorCode).toBe("no_transactions");
    expect(h.get().error).toBe(getTranslations("en").noTransactionsDetected);
    h.unmount();
  });
});
