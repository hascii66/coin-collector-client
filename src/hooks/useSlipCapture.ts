import { useCallback, useEffect, useRef, useState } from "react";
import { slipConsentService } from "../services/slipConsentService";
import { SlipApiError, slipService } from "../services/slipService";
import type {
  SlipCaptureResult,
  SlipCaptureStep,
  SlipConsentState,
  SlipDocumentTypeOption,
  SlipErrorCode,
  SlipImageAsset,
  SlipTransactionDraft,
  SlipTripContext,
} from "../types/slip";
import type { Translations } from "../utils/i18n";
import { useNetworkStatus } from "./useNetworkStatus";

export interface UseSlipCaptureOptions {
  online?: boolean;
  userId?: string;
  defaultDocumentType?: SlipDocumentTypeOption;
  tripContext?: SlipTripContext | null;
  onFallbackToManual?: (reason?: "declined" | "manual" | "error") => void;
}

export interface SlipCaptureViewModel {
  step: SlipCaptureStep;
  consentState: SlipConsentState;
  consentSheetOpen: boolean;
  privacyNoticeOpen: boolean;
  declinedManualNotice: boolean;
  isOnline: boolean;
  serviceDisabled: boolean;
  rateLimitRemainingSec: number;
  lastErrorCode: SlipErrorCode | null;
  documentType: SlipDocumentTypeOption;
  selectedImage: SlipImageAsset | null;
  result: SlipCaptureResult | null;
  error: string | null;
  openCapture: () => Promise<void>;
  openConsentSheet: () => void;
  closeConsentSheet: () => void;
  openPrivacyNotice: () => void;
  closePrivacyNotice: () => void;
  clearDeclinedNotice: () => void;
  setDocumentType: (docType: SlipDocumentTypeOption) => void;
  pickFromCamera: () => Promise<SlipImageAsset | null>;
  pickFromGallery: () => Promise<SlipImageAsset | null>;
  setSelectedImage: (image: SlipImageAsset | null) => void;
  acceptConsent: () => Promise<void>;
  declineConsent: () => Promise<void>;
  analyze: (imageOverride?: SlipImageAsset | null) => Promise<boolean>;
  retry: () => Promise<boolean>;
  reset: () => void;
  enterManually: () => void;
  applyToTransactionForm: (
    overrides?: Partial<SlipTransactionDraft>,
  ) => SlipTransactionDraft | null;
}

export function useSlipCapture(
  t: Translations,
  options: UseSlipCaptureOptions = {},
): SlipCaptureViewModel {
  const net = useNetworkStatus();
  const isOnline = options.online ?? net.isOnline;
  const userKey = options.userId || "default";

  const [step, setStep] = useState<SlipCaptureStep>("idle");
  const [consentState, setConsentState] = useState<SlipConsentState>("unset");
  const [consentSheetOpen, setConsentSheetOpen] = useState(false);
  const [privacyNoticeOpen, setPrivacyNoticeOpen] = useState(false);
  const [declinedManualNotice, setDeclinedManualNotice] = useState(false);
  const [serviceDisabled, setServiceDisabled] = useState(false);
  const [rateLimitUntilMs, setRateLimitUntilMs] = useState<number | null>(null);
  const [rateLimitRemainingSec, setRateLimitRemainingSec] = useState(0);
  const [lastErrorCode, setLastErrorCode] = useState<SlipErrorCode | null>(
    null,
  );
  const [documentType, setDocumentType] = useState<SlipDocumentTypeOption>(
    options.defaultDocumentType ?? "auto",
  );
  const [selectedImage, setSelectedImageState] =
    useState<SlipImageAsset | null>(null);
  const [result, setResult] = useState<SlipCaptureResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingAnalyzeRef = useRef<SlipImageAsset | null>(null);
  const downscaledAssetRef = useRef<{
    source: SlipImageAsset;
    prepared: SlipImageAsset;
  } | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    void slipConsentService.getConsent().then((state) => {
      if (mountedRef.current) setConsentState(state);
    });
    void slipConsentService.getRateLimitUntil(userKey).then((until) => {
      if (mountedRef.current && until && until > Date.now()) {
        setRateLimitUntilMs(until);
        setRateLimitRemainingSec(
          Math.max(1, Math.ceil((until - Date.now()) / 1000)),
        );
      }
    });
    return () => {
      mountedRef.current = false;
    };
  }, [userKey]);

  useEffect(() => {
    if (!rateLimitUntilMs) {
      setRateLimitRemainingSec(0);
      return;
    }
    const update = () => {
      const rem = Math.ceil((rateLimitUntilMs - Date.now()) / 1000);
      if (rem <= 0) {
        setRateLimitRemainingSec(0);
        setRateLimitUntilMs(null);
        void slipConsentService.clearRateLimitUntil(userKey);
      } else {
        setRateLimitRemainingSec(rem);
      }
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [rateLimitUntilMs, userKey]);

  const runAnalysis = useCallback(
    async (asset: SlipImageAsset): Promise<boolean> => {
      if (!isOnline) {
        setLastErrorCode("offline");
        setError(t.slipNeedsConnection);
        setStep("error");
        return false;
      }
      if (rateLimitUntilMs && rateLimitUntilMs > Date.now()) {
        setLastErrorCode("rate_limited");
        setError(t.slipRateLimited);
        setStep("error");
        return false;
      }

      setError(null);
      setLastErrorCode(null);
      setStep("analyzing");
      try {
        const prepared =
          downscaledAssetRef.current &&
          (downscaledAssetRef.current.source === asset ||
            downscaledAssetRef.current.prepared === asset)
            ? downscaledAssetRef.current.prepared
            : await slipService.downscaleImage(asset);
        downscaledAssetRef.current = { source: asset, prepared };
        if (mountedRef.current) {
          setSelectedImageState(prepared);
        }
        const tzOffsetMinutes = -new Date().getTimezoneOffset();
        const res = await slipService.analyzeSlip(
          prepared,
          prepared.mimeType || "image/jpeg",
          tzOffsetMinutes,
          options.tripContext?.tripId,
          documentType,
        );
        if (!mountedRef.current) return false;
        setServiceDisabled(false);
        setResult({
          analysis: res.analysis,
          provider: res.provider,
          model: res.model,
          cached: res.cached,
          image: prepared,
        });
        setStep("preview");
        return true;
      } catch (e) {
        if (!mountedRef.current) return false;
        if (e instanceof SlipApiError) {
          setLastErrorCode(e.code);
          switch (e.code) {
            case "rate_limited": {
              const secs =
                e.retryAfterSeconds && e.retryAfterSeconds > 0
                  ? e.retryAfterSeconds
                  : 3600;
              const until = Date.now() + secs * 1000;
              setRateLimitUntilMs(until);
              setRateLimitRemainingSec(secs);
              void slipConsentService.setRateLimitUntil(until, userKey);
              setError(t.slipRateLimited);
              break;
            }
            case "offline":
              setError(t.slipNeedsConnection);
              break;
            case "invalid_image":
              setError(e.message || t.slipUnavailableManual);
              break;
            case "disabled":
              setServiceDisabled(true);
              setError(t.slipUnavailableManual);
              break;
            case "forbidden":
              setError(t.notTripMember);
              break;
            case "trip_ended":
              setError(t.tripEndedNoNewTxn);
              break;
            case "unavailable":
            default:
              setError(t.slipUnavailableManual);
              break;
          }
        } else {
          setLastErrorCode("unavailable");
          setError(t.slipUnavailableManual);
        }
        setStep("error");
        return false;
      }
    },
    [
      documentType,
      isOnline,
      options.tripContext?.tripId,
      rateLimitUntilMs,
      t,
      userKey,
    ],
  );

  const openCapture = useCallback(async () => {
    setError(null);
    setLastErrorCode(null);
    const [current, persistedLimit] = await Promise.all([
      slipConsentService.getConsent(),
      slipConsentService.getRateLimitUntil(userKey),
    ]);
    if (!mountedRef.current) return;
    setConsentState(current);
    if (persistedLimit && persistedLimit > Date.now()) {
      setRateLimitUntilMs(persistedLimit);
      setRateLimitRemainingSec(
        Math.max(1, Math.ceil((persistedLimit - Date.now()) / 1000)),
      );
    } else {
      setRateLimitUntilMs(null);
      setRateLimitRemainingSec(0);
    }
    if (current === "declined") {
      setDeclinedManualNotice(true);
      setStep("idle");
      options.onFallbackToManual?.("declined");
      return;
    }
    setDeclinedManualNotice(false);
    downscaledAssetRef.current = null;
    setSelectedImageState(null);
    setResult(null);
    setStep("picking");
  }, [options.onFallbackToManual, userKey]);

  const openConsentSheet = useCallback(() => {
    setConsentSheetOpen(true);
  }, []);

  const closeConsentSheet = useCallback(() => {
    setConsentSheetOpen(false);
    pendingAnalyzeRef.current = null;
    setStep((prev) => (prev === "consent" ? "picking" : prev));
  }, []);

  const openPrivacyNotice = useCallback(() => {
    setPrivacyNoticeOpen(true);
  }, []);

  const closePrivacyNotice = useCallback(() => {
    setPrivacyNoticeOpen(false);
  }, []);

  const clearDeclinedNotice = useCallback(() => {
    setDeclinedManualNotice(false);
  }, []);

  const setSelectedImage = useCallback((image: SlipImageAsset | null) => {
    downscaledAssetRef.current = null;
    setSelectedImageState(image);
    setError(null);
    setLastErrorCode(null);
  }, []);

  const pickFromCamera = useCallback(async () => {
    setError(null);
    const picked = await slipService.pickFromCamera();
    if (picked && mountedRef.current) {
      setSelectedImageState(picked);
      setStep("picking");
    }
    return picked;
  }, []);

  const pickFromGallery = useCallback(async () => {
    setError(null);
    const picked = await slipService.pickFromGallery();
    if (picked && mountedRef.current) {
      setSelectedImageState(picked);
      setStep("picking");
    }
    return picked;
  }, []);

  const analyze = useCallback(
    async (imageOverride?: SlipImageAsset | null): Promise<boolean> => {
      const target = imageOverride ?? selectedImage;
      if (!target) return false;
      if (imageOverride) {
        setSelectedImageState(imageOverride);
      }
      if (!isOnline) {
        setLastErrorCode("offline");
        setError(t.slipNeedsConnection);
        setStep("error");
        return false;
      }
      if (rateLimitUntilMs && rateLimitUntilMs > Date.now()) {
        setLastErrorCode("rate_limited");
        setError(t.slipRateLimited);
        setStep("error");
        return false;
      }

      const currentConsent = await slipConsentService.getConsent();
      if (!mountedRef.current) return false;
      setConsentState(currentConsent);
      if (currentConsent !== "accepted") {
        pendingAnalyzeRef.current = target;
        setStep("consent");
        setConsentSheetOpen(true);
        return false;
      }
      return runAnalysis(target);
    },
    [
      isOnline,
      rateLimitUntilMs,
      runAnalysis,
      selectedImage,
      t.slipNeedsConnection,
      t.slipRateLimited,
    ],
  );

  const acceptConsent = useCallback(async () => {
    await slipConsentService.setConsent("accepted");
    if (!mountedRef.current) return;
    setConsentState("accepted");
    setDeclinedManualNotice(false);
    setConsentSheetOpen(false);

    const pending = pendingAnalyzeRef.current;
    pendingAnalyzeRef.current = null;
    if (pending) {
      await runAnalysis(pending);
    }
  }, [runAnalysis]);

  const declineConsent = useCallback(async () => {
    await slipConsentService.setConsent("declined");
    if (!mountedRef.current) return;
    setConsentState("declined");
    setConsentSheetOpen(false);
    pendingAnalyzeRef.current = null;
    setSelectedImageState(null);
    setResult(null);
    setError(null);
    setStep("idle");
    setDeclinedManualNotice(true);
    options.onFallbackToManual?.("declined");
  }, [options.onFallbackToManual]);

  const retry = useCallback(async (): Promise<boolean> => {
    const img = result?.image ?? selectedImage;
    if (!img) return false;
    return analyze(img);
  }, [analyze, result?.image, selectedImage]);

  const reset = useCallback(() => {
    pendingAnalyzeRef.current = null;
    downscaledAssetRef.current = null;
    setStep("idle");
    setConsentSheetOpen(false);
    setSelectedImageState(null);
    setResult(null);
    setError(null);
    setLastErrorCode(null);
  }, []);

  const enterManually = useCallback(() => {
    pendingAnalyzeRef.current = null;
    setStep("idle");
    setConsentSheetOpen(false);
    setSelectedImageState(null);
    setResult(null);
    setError(null);
    options.onFallbackToManual?.("manual");
  }, [options.onFallbackToManual]);

  const applyToTransactionForm = useCallback(
    (
      overrides?: Partial<SlipTransactionDraft>,
    ): SlipTransactionDraft | null => {
      if (!result) return null;
      const a = result.analysis;
      const draft: SlipTransactionDraft = {
        documentType: overrides?.documentType ?? a.document_type ?? "bank_slip",
        amount: overrides?.amount ?? a.amount,
        currency: (overrides?.currency ?? a.currency ?? "THB")
          .trim()
          .toUpperCase(),
        date: overrides?.date ?? a.date,
        merchantAsNote: overrides?.merchantAsNote ?? a.merchant,
        type:
          overrides?.type ??
          (a.document_type === "receipt" ? "expense" : a.type),
        categorySuggestion:
          overrides?.categorySuggestion ?? a.category_suggestion,
        tripCategorySuggestion:
          overrides?.tripCategorySuggestion ??
          a.trip_category_suggestion ??
          undefined,
        suggestedPaidByEmail:
          overrides?.suggestedPaidByEmail ??
          a.suggested_paid_by_email ??
          undefined,
        paidByUserId: overrides?.paidByUserId,
        categoryId: overrides?.categoryId,
        confidence: overrides?.confidence ?? a.confidence,
        rawText: overrides?.rawText ?? a.raw_text,
      };
      setStep("done");
      return draft;
    },
    [result],
  );

  return {
    step,
    consentState,
    consentSheetOpen,
    privacyNoticeOpen,
    declinedManualNotice,
    isOnline,
    serviceDisabled,
    rateLimitRemainingSec,
    lastErrorCode,
    documentType,
    selectedImage,
    result,
    error,
    openCapture,
    openConsentSheet,
    closeConsentSheet,
    openPrivacyNotice,
    closePrivacyNotice,
    clearDeclinedNotice,
    setDocumentType,
    pickFromCamera,
    pickFromGallery,
    setSelectedImage,
    acceptConsent,
    declineConsent,
    analyze,
    retry,
    reset,
    enterManually,
    applyToTransactionForm,
  };
}
