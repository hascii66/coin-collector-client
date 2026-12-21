import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiHttpError } from "../services/apiClient";
import { screenshotGroupService } from "../services/screenshotGroupService";
import { slipConsentService } from "../services/slipConsentService";
import { SlipApiError, slipService } from "../services/slipService";
import {
  isDuplicateTransactionError,
  transactionService,
} from "../services/transactionService";
import { tripService } from "../services/tripService";
import type { CategoryDTO } from "../types/category";
import {
  isScreenshotAnalysis,
  type ScreenshotAnalysis,
  type ScreenshotEditableItem,
  type ScreenshotImportResult,
  type SingleSlipAnalysis,
  type SlipCaptureResult,
  type SlipCaptureStep,
  type SlipConsentState,
  type SlipDocumentTypeOption,
  type SlipErrorCode,
  type SlipImageAsset,
  type SlipTransactionDraft,
  type SlipTripContext,
} from "../types/slip";
import type { Translations } from "../utils/i18n";
import { matchCategorySuggestion } from "../utils/slipCategoryMatch";
import { useNetworkStatus } from "./useNetworkStatus";

export interface UseSlipCaptureOptions {
  online?: boolean;
  userId?: string;
  defaultAccountId?: string | null;
  defaultDocumentType?: SlipDocumentTypeOption;
  tripContext?: SlipTripContext | null;
  categories?: CategoryDTO[];
  baseCurrency?: string;
  onImported?: () => void | Promise<void>;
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
  singleAnalysis: SingleSlipAnalysis | null;
  screenshotAnalysis: ScreenshotAnalysis | null;
  multiItems: ScreenshotEditableItem[];
  importProgress: { done: number; total: number } | null;
  importResult: ScreenshotImportResult | null;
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
  toggleTransaction: (index: number) => void;
  selectAll: () => void;
  deselectAll: () => void;
  editTransaction: (
    index: number,
    patch: Partial<ScreenshotEditableItem>,
  ) => void;
  importSelected: () => Promise<ScreenshotImportResult>;
  importAllAsTrip: () => Promise<ScreenshotImportResult>;
}

const EMPTY_CATEGORIES: CategoryDTO[] = [];

function buildMultiItems(
  analysis: ScreenshotAnalysis,
  categories: CategoryDTO[],
  tripMode: boolean,
  recorderUserId?: string,
): ScreenshotEditableItem[] {
  const groupId = analysis.screenshot_group_id || "shot";
  return analysis.transactions.map((tx, idx) => {
    const matched = matchCategorySuggestion(
      tx.category_suggestion || "",
      categories,
      tx.type,
    );
    return {
      ...tx,
      source_app: tx.source_app || analysis.source_app || "other",
      id: `${groupId}-${idx}`,
      selected: true,
      categoryId: matched?.id,
      paidByUserId: tripMode ? recorderUserId || undefined : undefined,
      importStatus: "pending",
    };
  });
}

export function useSlipCapture(
  t: Translations,
  options: UseSlipCaptureOptions = {},
): SlipCaptureViewModel {
  const net = useNetworkStatus();
  const isOnline = options.online ?? net.isOnline;
  const userKey = options.userId || "default";
  const categories = options.categories ?? EMPTY_CATEGORIES;
  const tripId = options.tripContext?.tripId;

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
  const [multiItems, setMultiItems] = useState<ScreenshotEditableItem[]>([]);
  const [importProgress, setImportProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [importResult, setImportResult] =
    useState<ScreenshotImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingAnalyzeRef = useRef<SlipImageAsset | null>(null);
  const downscaledAssetRef = useRef<{
    source: SlipImageAsset;
    prepared: SlipImageAsset;
  } | null>(null);
  const mountedRef = useRef(true);
  const importingRef = useRef(false);

  const singleAnalysis: SingleSlipAnalysis | null = useMemo(() => {
    if (!result || isScreenshotAnalysis(result.analysis)) return null;
    return result.analysis;
  }, [result]);

  const screenshotAnalysis: ScreenshotAnalysis | null = useMemo(() => {
    if (!result || !isScreenshotAnalysis(result.analysis)) return null;
    return result.analysis;
  }, [result]);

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
        setImportResult(null);
        setImportProgress(null);
        if (isScreenshotAnalysis(res.analysis)) {
          if (
            !res.analysis.transactions ||
            res.analysis.transactions.length === 0
          ) {
            setLastErrorCode("no_transactions");
            setError(t.noTransactionsDetected);
            setStep("error");
            return false;
          }
          setResult({
            analysis: res.analysis,
            provider: res.provider,
            model: res.model,
            cached: res.cached,
            image: prepared,
          });
          setMultiItems(
            buildMultiItems(
              res.analysis,
              categories,
              Boolean(tripId),
              options.userId,
            ),
          );
          setStep("preview_multi");
          return true;
        }
        setMultiItems([]);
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
            case "no_transactions":
              setError(t.noTransactionsDetected);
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
      categories,
      documentType,
      isOnline,
      options.userId,
      rateLimitUntilMs,
      t,
      tripId,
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
    setMultiItems([]);
    setImportProgress(null);
    setImportResult(null);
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
    setMultiItems([]);
    setImportProgress(null);
    setImportResult(null);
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
    setMultiItems([]);
    setImportProgress(null);
    setImportResult(null);
    setError(null);
    setLastErrorCode(null);
  }, []);

  const enterManually = useCallback(() => {
    pendingAnalyzeRef.current = null;
    setStep("idle");
    setConsentSheetOpen(false);
    setSelectedImageState(null);
    setResult(null);
    setMultiItems([]);
    setImportProgress(null);
    setImportResult(null);
    setError(null);
    options.onFallbackToManual?.("manual");
  }, [options.onFallbackToManual]);

  const applyToTransactionForm = useCallback(
    (
      overrides?: Partial<SlipTransactionDraft>,
    ): SlipTransactionDraft | null => {
      if (!result || isScreenshotAnalysis(result.analysis)) return null;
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

  const toggleTransaction = useCallback((index: number) => {
    setMultiItems((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, selected: !item.selected } : item,
      ),
    );
  }, []);

  const selectAll = useCallback(() => {
    setMultiItems((prev) => prev.map((item) => ({ ...item, selected: true })));
  }, []);

  const deselectAll = useCallback(() => {
    setMultiItems((prev) => prev.map((item) => ({ ...item, selected: false })));
  }, []);

  const editTransaction = useCallback(
    (index: number, patch: Partial<ScreenshotEditableItem>) => {
      setMultiItems((prev) =>
        prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
      );
    },
    [],
  );

  const runBulkImport = useCallback(
    async (asTrip: boolean): Promise<ScreenshotImportResult> => {
      const empty: ScreenshotImportResult = {
        imported: 0,
        duplicates: 0,
        failed: 0,
        queued: 0,
        items: [],
      };
      if (importingRef.current || !screenshotAnalysis) return empty;
      if (asTrip && !tripId) return empty;

      const targetIndices = multiItems
        .map((item, idx) => ({ item, idx }))
        .filter(
          ({ item }) =>
            item.selected &&
            item.importStatus !== "imported" &&
            item.importStatus !== "duplicate",
        )
        .map(({ idx }) => idx);

      if (targetIndices.length === 0) return empty;

      importingRef.current = true;
      setStep("importing");
      setImportProgress({ done: 0, total: targetIndices.length });

      let imported = 0;
      let duplicates = 0;
      let failed = 0;
      let queued = 0;
      const itemResults: ScreenshotImportResult["items"] = [];
      const nextItems = [...multiItems];

      try {
        for (let i = 0; i < targetIndices.length; i += 1) {
          const idx = targetIndices[i];
          const item = nextItems[idx];
          const resolvedCategory =
            (item.categoryId
              ? categories.find((c) => c.id === item.categoryId)?.name
              : undefined) ||
            item.category_suggestion?.trim() ||
            "Other";
          const noteText = (item.note || item.merchant || "").trim();
          const amt = Number(item.amount) || 0;
          const cur = (item.currency || options.baseCurrency || "THB")
            .trim()
            .toUpperCase();
          const groupId = screenshotAnalysis.screenshot_group_id || undefined;
          const sourceApp =
            item.source_app || screenshotAnalysis.source_app || "other";

          try {
            if (asTrip && tripId) {
              const created = await tripService.createTripTransaction(tripId, {
                paid_by_user_id: item.paidByUserId || options.userId,
                type: item.type,
                currency: cur,
                original_amount: amt,
                exchange_rate: 1,
                base_amount: amt,
                category_id: item.categoryId || null,
                note: noteText || item.merchant,
                date: item.date,
                source_app: sourceApp,
                screenshot_group_id: groupId,
                source_order_id: item.source_order_id ?? undefined,
                is_group_order: Boolean(item.is_group_order),
              });
              const isQueued = created?.user_id === "offline";
              if (isQueued) queued += 1;
              else imported += 1;
              nextItems[idx] = {
                ...item,
                importStatus: "imported",
                importError: isQueued ? t.queuedOfflineStatus : undefined,
              };
              itemResults.push({
                index: idx,
                status: "imported",
                error: isQueued ? t.queuedOfflineStatus : undefined,
              });
            } else {
              const created = await transactionService.create({
                account_id: options.defaultAccountId || undefined,
                type: item.type,
                amount: amt,
                original_amount: amt,
                exchange_rate: 1,
                base_amount: amt,
                currency: cur,
                category: resolvedCategory,
                date: item.date,
                note: noteText || item.merchant,
                source_app: sourceApp,
                screenshot_group_id: groupId,
                source_order_id: item.source_order_id ?? undefined,
                is_group_order: Boolean(item.is_group_order),
              });
              const isQueued = created?.user_id === "offline";
              if (isQueued) queued += 1;
              else imported += 1;
              nextItems[idx] = {
                ...item,
                importStatus: "imported",
                importError: isQueued ? t.queuedOfflineStatus : undefined,
              };
              itemResults.push({
                index: idx,
                status: "imported",
                error: isQueued ? t.queuedOfflineStatus : undefined,
              });
            }
          } catch (e) {
            if (isDuplicateTransactionError(e)) {
              duplicates += 1;
              nextItems[idx] = {
                ...item,
                importStatus: "duplicate",
                importError: t.alreadyImportedStatus,
              };
              itemResults.push({
                index: idx,
                status: "duplicate",
                error: t.alreadyImportedStatus,
              });
            } else if (e instanceof ApiHttpError && e.status === 429) {
              const secs =
                e.retryAfterSeconds && e.retryAfterSeconds > 0
                  ? e.retryAfterSeconds
                  : 60;
              const until = Date.now() + secs * 1000;
              setRateLimitUntilMs(until);
              setRateLimitRemainingSec(secs);
              void slipConsentService.setRateLimitUntil(until, userKey);
              failed += 1;
              nextItems[idx] = {
                ...item,
                importStatus: "failed",
                importError: t.rateLimitPauseHint,
              };
              itemResults.push({
                index: idx,
                status: "failed",
                error: t.rateLimitPauseHint,
              });
              if (mountedRef.current) {
                setMultiItems([...nextItems]);
                setImportProgress({ done: i + 1, total: targetIndices.length });
              }
              break;
            } else {
              failed += 1;
              const msg = e instanceof Error ? e.message : t.failedStatus;
              nextItems[idx] = {
                ...item,
                importStatus: "failed",
                importError: msg,
              };
              itemResults.push({
                index: idx,
                status: "failed",
                error: msg,
              });
            }
          }

          if (mountedRef.current) {
            setMultiItems([...nextItems]);
            setImportProgress({ done: i + 1, total: targetIndices.length });
          }
        }

        const summary: ScreenshotImportResult = {
          imported,
          duplicates,
          failed,
          queued,
          items: itemResults,
        };
        if (
          (imported > 0 || queued > 0) &&
          !asTrip &&
          screenshotAnalysis.screenshot_group_id
        ) {
          const sumTotal =
            screenshotAnalysis.summary?.total_amount ??
            multiItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
          void screenshotGroupService.save({
            screenshot_group_id: screenshotAnalysis.screenshot_group_id,
            source_app: screenshotAnalysis.source_app,
            summary_total: Math.round(sumTotal * 100) / 100,
            transaction_count:
              screenshotAnalysis.summary?.transaction_count ??
              screenshotAnalysis.transactions.length,
            currency: (
              multiItems[0]?.currency ||
              options.baseCurrency ||
              "THB"
            ).toUpperCase(),
            imported_at: new Date().toISOString(),
          });
        }
        if (imported > 0 || queued > 0) {
          await options.onImported?.();
        }
        if (mountedRef.current) {
          setImportResult(summary);
          setImportProgress(null);
          setStep("done_multi");
        }
        return summary;
      } finally {
        importingRef.current = false;
      }
    },
    [
      categories,
      multiItems,
      options.baseCurrency,
      options.defaultAccountId,
      options.onImported,
      options.userId,
      screenshotAnalysis,
      t.alreadyImportedStatus,
      t.failedStatus,
      t.queuedOfflineStatus,
      t.rateLimitPauseHint,
      tripId,
      userKey,
    ],
  );

  const importSelected = useCallback(
    () => runBulkImport(Boolean(tripId)),
    [runBulkImport, tripId],
  );

  const importAllAsTrip = useCallback(
    () => runBulkImport(true),
    [runBulkImport],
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
    singleAnalysis,
    screenshotAnalysis,
    multiItems,
    importProgress,
    importResult,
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
    toggleTransaction,
    selectAll,
    deselectAll,
    editTransaction,
    importSelected,
    importAllAsTrip,
  };
}
