import type { SourceApp } from "./slip";
import type { TransactionType } from "./transaction";

export type TripMemberRole = "owner" | "member";
export type TripMemberStatus = "pending" | "accepted" | "declined";

export interface Trip {
  id: string;
  owner_user_id: string;
  name: string;
  start_date: string;
  end_date: string | null;
  base_currency: string;
  budget_amount: number | null;
  is_active: boolean;
  ended_at?: string | null;
  transferred_from_user_id?: string | null;
  is_ended?: boolean;
  can_add_transactions?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface TripSummary extends Trip {
  member_count: number;
  txn_count: number;
  spent_base: number;
}

export interface TripMember {
  id: string;
  trip_id: string;
  user_id: string | null;
  role: TripMemberRole;
  status: TripMemberStatus;
  invited_by_user_id: string | null;
  invited_email: string | null;
  display_name?: string;
  joined_at: string | null;
  left_at?: string | null;
  created_at?: string;
}

export interface TripTotals {
  spent_base: number;
  income_base: number;
  net_base: number;
  txn_count: number;
}

export interface TripDetail extends Trip {
  members: TripMember[];
  totals: TripTotals;
  member_count: number;
}

export interface TripTransaction {
  id: string;
  trip_id: string;
  user_id: string;
  paid_by_user_id: string;
  recorder_name?: string;
  type: TransactionType;
  amount: number;
  currency: string;
  original_amount: number;
  exchange_rate: number;
  base_amount: number;
  category_id: string | null;
  note: string;
  date: string;
  source_app?: SourceApp | null;
  screenshot_group_id?: string | null;
  source_order_id?: string | null;
  is_group_order?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface TripInvite {
  member: TripMember;
  created: boolean;
}

export interface PendingTripInviteItem {
  trip_id: string;
  trip_name: string;
  base_currency: string;
  start_date: string;
  end_date?: string | null;
  ended_at?: string | null;
  is_ended?: boolean;
  is_active?: boolean;
  member: TripMember;
}

export interface UpsertTripRequest {
  name: string;
  start_date: string;
  end_date?: string | null;
  base_currency: string;
  budget_amount?: number | null;
}

export interface UpsertTripTransactionRequest {
  paid_by_user_id?: string;
  type: TransactionType;
  currency: string;
  original_amount: number;
  exchange_rate: number;
  base_amount?: number;
  category_id?: string | null;
  note: string;
  date: string;
  source_app?: SourceApp | null;
  screenshot_group_id?: string | null;
  source_order_id?: string | null;
  is_group_order?: boolean;
}

export interface TripFXRateResponse {
  rate: number;
  date: string;
  source: string;
}

export interface TripBudget {
  id: string;
  trip_id: string;
  category_id: string | null;
  name: string;
  color: string;
  budget: number;
  spent_base: number;
  remaining: number;
  percentage: number;
  created_at?: string;
  updated_at?: string;
}

export interface UpsertTripBudgetRequest {
  category_id: string | null;
  amount: number;
}

export interface SettleUpMemberBalance {
  user_id: string;
  display_name?: string;
  paid_by_total: number;
  share: number;
  balance: number;
  has_left?: boolean;
}

export interface SettleUpEntry {
  from_user_id: string;
  to_user_id: string;
  amount_base: number;
}

export interface SettleUpResponse {
  trip_id: string;
  base_currency: string;
  total_spent: number;
  balances: SettleUpMemberBalance[];
  transfers: SettleUpEntry[];
}

export type TripExportFormat = "csv" | "json";

export interface TripExportOptions {
  format: TripExportFormat;
  from?: string;
  to?: string;
}
