import type { TransactionType } from "./transaction";

export type DocumentType = "bank_slip" | "receipt" | "app_screenshot";
export type SlipDocumentTypeOption =
  | "auto"
  | "slip"
  | "receipt"
  | "app_screenshot";
export type SourceApp =
  | "grab"
  | "lineman"
  | "foodpanda"
  | "shopee"
  | "lazada"
  | "other";

export const SOURCE_APP_LABELS: Record<SourceApp, string> = {
  grab: "Grab",
  lineman: "LINEMAN",
  foodpanda: "foodpanda",
  shopee: "Shopee",
  lazada: "Lazada",
  other: "Other",
};

export function formatSourceAppLabel(
  app: SourceApp | string | null | undefined,
): string {
  const key = (app ?? "").trim().toLowerCase() as SourceApp;
  return SOURCE_APP_LABELS[key] ?? (app?.trim() || "Other");
}

export interface ReceiptLineItem {
  name: string;
  qty: number;
  unit_price: number;
  line_total: number;
}

export interface SlipReceiptDetails {
  subtotal: number | null;
  tax: number | null;
  tax_included: boolean;
  line_items: ReceiptLineItem[];
  merchant_address: string;
  receipt_number: string;
}

export interface SingleSlipAnalysis {
  document_type?: "bank_slip" | "receipt";
  amount: number;
  currency: string;
  date: string;
  merchant: string;
  type: TransactionType;
  category_suggestion: string;
  suggested_paid_by_email?: string | null;
  trip_category_suggestion?: string | null;
  confidence: Record<string, number>;
  raw_text: string;
  warnings: string[];
  receipt?: SlipReceiptDetails | null;
}

export interface ScreenshotTransaction {
  merchant: string;
  amount: number;
  currency: string;
  date: string;
  type: TransactionType;
  category_suggestion: string;
  source_app: SourceApp;
  source_order_id?: string | null;
  is_group_order: boolean;
  item_count?: number;
  note: string;
  confidence: Record<string, number>;
}

export interface ScreenshotSummary {
  total_amount: number;
  transaction_count: number;
  date_range: [string, string] | string[];
  warnings: string[];
}

export interface ScreenshotAnalysis {
  document_type: "app_screenshot";
  source_app: SourceApp;
  screenshot_group_id: string;
  transactions: ScreenshotTransaction[];
  summary: ScreenshotSummary;
  raw_text: string;
}

export type SlipAnalysis = SingleSlipAnalysis | ScreenshotAnalysis;

export function isScreenshotAnalysis(
  analysis: SlipAnalysis | null | undefined,
): analysis is ScreenshotAnalysis {
  return Boolean(
    analysis &&
      analysis.document_type === "app_screenshot" &&
      Array.isArray((analysis as ScreenshotAnalysis).transactions),
  );
}

export interface SlipTripContext {
  tripId: string;
  tripBaseCurrency: string;
  tripCategoryNames: string[];
  acceptedMemberEmails: string[];
}

export interface SlipAnalyzeResponseDTO {
  analysis: SlipAnalysis;
  provider: string;
  model: string;
  cached: boolean;
}

export type SlipConsentState = "unset" | "accepted" | "declined";

export interface SlipImageAsset {
  name: string;
  mimeType: string;
  size?: number;
  uri?: string;
  previewUrl?: string;
  file?: File | Blob;
  base64?: string;
  width?: number;
  height?: number;
}

export interface SlipCaptureResult {
  analysis: SlipAnalysis;
  provider: string;
  model: string;
  cached: boolean;
  image: SlipImageAsset;
}

export interface SlipTransactionDraft {
  documentType?: DocumentType;
  amount: number;
  currency: string;
  date: string;
  merchantAsNote: string;
  type: TransactionType;
  categorySuggestion: string;
  tripCategorySuggestion?: string;
  suggestedPaidByEmail?: string;
  paidByUserId?: string;
  categoryId?: string;
  confidence: Record<string, number>;
  rawText: string;
}

export type ScreenshotItemImportStatus =
  | "pending"
  | "imported"
  | "duplicate"
  | "failed";

export interface ScreenshotEditableItem extends ScreenshotTransaction {
  id: string;
  selected: boolean;
  categoryId?: string;
  paidByUserId?: string;
  importStatus: ScreenshotItemImportStatus;
  importError?: string;
}

export interface ScreenshotImportResult {
  imported: number;
  duplicates: number;
  failed: number;
  queued?: number;
  items: {
    index: number;
    status: ScreenshotItemImportStatus;
    error?: string;
  }[];
}

export type SlipCaptureStep =
  | "idle"
  | "picking"
  | "consent"
  | "analyzing"
  | "preview"
  | "preview_multi"
  | "importing"
  | "done"
  | "done_multi"
  | "error";

export type SlipErrorCode =
  | "invalid_image"
  | "rate_limited"
  | "unavailable"
  | "disabled"
  | "offline"
  | "forbidden"
  | "trip_ended"
  | "no_transactions";
