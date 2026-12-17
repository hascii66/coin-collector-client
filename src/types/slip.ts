import type { TransactionType } from "./transaction";

export interface SlipAnalysis {
  amount: number;
  currency: string;
  date: string;
  merchant: string;
  type: TransactionType;
  category_suggestion: string;
  confidence: Record<string, number>;
  raw_text: string;
  warnings: string[];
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
  amount: number;
  currency: string;
  date: string;
  merchantAsNote: string;
  type: TransactionType;
  categorySuggestion: string;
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
  | "offline";
