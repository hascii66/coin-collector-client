import type { TransactionType } from "./transaction";

export type DocumentType = "bank_slip" | "receipt";
export type SlipDocumentTypeOption = "auto" | "slip" | "receipt";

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

export interface SlipAnalysis {
  document_type?: DocumentType;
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

export type SlipCaptureStep =
  | "idle"
  | "picking"
  | "consent"
  | "analyzing"
  | "preview"
  | "done"
  | "error";

export type SlipErrorCode =
  | "invalid_image"
  | "rate_limited"
  | "unavailable"
  | "disabled"
  | "offline"
  | "forbidden"
  | "trip_ended";
