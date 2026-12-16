export type ImportFormat = "csv" | "json";

export type ImportTarget = "personal" | { tripId: string };

export interface PickedImportFile {
  name: string;
  size?: number;
  mimeType?: string;
  file?: File;
  uri?: string;
  content?: string;
}

export interface ImportInvalidRowDTO {
  row: number;
  reason: string;
}

export interface ImportSampleRowDTO {
  row: number;
  date: string;
  type: "income" | "expense";
  currency: string;
  original_amount: number;
  exchange_rate: number;
  base_amount: number;
  category_name: string;
  note: string;
  account_name?: string;
  paid_by_email?: string;
}

export interface ImportWouldCreateDTO {
  transactions: number;
  categories: number;
  accounts: number;
}

export interface ImportResultDTO {
  dry_run: boolean;
  total_rows: number;
  valid_rows: number;
  invalid_rows?: ImportInvalidRowDTO[];
  duplicate_rows: number;
  would_create: ImportWouldCreateDTO;
  sample?: ImportSampleRowDTO[];
  created: number;
  skipped_duplicates: number;
  failed?: ImportInvalidRowDTO[];
}

export interface UploadImportOptions {
  format: ImportFormat;
  dryRun: boolean;
  accountId?: string | null;
  autoCreateCategories: boolean;
  autoCreateAccounts?: boolean;
}
