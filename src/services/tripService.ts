import { apiRequest, apiRequestRaw } from "./apiClient";
import {
  DuplicateTransactionError,
  isDuplicateTransactionError,
} from "./transactionService";
import { settingsService } from "./settingsService";
import {
  buildTripExportFilename,
  parseDownloadFilename,
  resolveExportMimeType,
} from "../utils/exportData";
import type {
  PendingTripInviteItem,
  SettleUpResponse,
  Trip,
  TripBudget,
  TripDetail,
  TripExportOptions,
  TripFXRateResponse,
  TripInvite,
  TripMember,
  TripSummary,
  TripTransaction,
  UpsertTripBudgetRequest,
  UpsertTripRequest,
  UpsertTripTransactionRequest,
} from "../types/trip";

export const tripService = {
  listTrips(includeLeft = false): Promise<TripSummary[]> {
    return apiRequest<TripSummary[]>(
      includeLeft ? "/api/v1/trips?include_left=true" : "/api/v1/trips",
    );
  },

  listPendingInvites(): Promise<PendingTripInviteItem[]> {
    return apiRequest<PendingTripInviteItem[]>("/api/v1/trips/invites");
  },

  createTrip(input: UpsertTripRequest): Promise<Trip> {
    return apiRequest<Trip>("/api/v1/trips", {
      method: "POST",
      body: JSON.stringify({
        name: input.name.trim(),
        start_date: input.start_date,
        end_date: input.end_date || null,
        base_currency: input.base_currency.trim().toUpperCase(),
        budget_amount: input.budget_amount ?? null,
      }),
    });
  },

  getTrip(tripId: string): Promise<TripDetail> {
    return apiRequest<TripDetail>(
      `/api/v1/trips/${encodeURIComponent(tripId)}`,
    );
  },

  updateTrip(tripId: string, input: UpsertTripRequest): Promise<Trip> {
    return apiRequest<Trip>(`/api/v1/trips/${encodeURIComponent(tripId)}`, {
      method: "PUT",
      body: JSON.stringify({
        name: input.name.trim(),
        start_date: input.start_date,
        end_date: input.end_date || null,
        base_currency: input.base_currency.trim().toUpperCase(),
        budget_amount: input.budget_amount ?? null,
      }),
    });
  },

  deleteTrip(tripId: string): Promise<void> {
    return apiRequest<void>(`/api/v1/trips/${encodeURIComponent(tripId)}`, {
      method: "DELETE",
    });
  },

  transferOwnership(tripId: string, newOwnerUserId: string): Promise<Trip> {
    return apiRequest<Trip>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/transfer-ownership`,
      {
        method: "POST",
        body: JSON.stringify({ new_owner_user_id: newOwnerUserId }),
      },
    );
  },

  leaveTrip(tripId: string): Promise<void> {
    return apiRequest<void>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/leave`,
      { method: "POST" },
    );
  },

  endTrip(tripId: string): Promise<Trip> {
    return apiRequest<Trip>(`/api/v1/trips/${encodeURIComponent(tripId)}/end`, {
      method: "POST",
    });
  },

  inviteMember(tripId: string, email: string): Promise<TripInvite> {
    return apiRequest<TripInvite>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/invite`,
      {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      },
    );
  },

  acceptInvite(tripId: string, memberId: string): Promise<TripMember> {
    return apiRequest<TripMember>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/members/${encodeURIComponent(memberId)}/accept`,
      { method: "POST" },
    );
  },

  declineInvite(tripId: string, memberId: string): Promise<TripMember> {
    return apiRequest<TripMember>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/members/${encodeURIComponent(memberId)}/decline`,
      { method: "POST" },
    );
  },

  removeMember(tripId: string, memberId: string): Promise<void> {
    return apiRequest<void>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/members/${encodeURIComponent(memberId)}`,
      { method: "DELETE" },
    );
  },

  listTripTransactions(
    tripId: string,
    from?: string,
    to?: string,
  ): Promise<TripTransaction[]> {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const qs = params.toString();
    return apiRequest<TripTransaction[]>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/transactions${qs ? `?${qs}` : ""}`,
    );
  },

  async createTripTransaction(
    tripId: string,
    input: UpsertTripTransactionRequest,
  ): Promise<TripTransaction> {
    const body: UpsertTripTransactionRequest = {
      ...input,
      ...(input.source_app ? { source_app: input.source_app } : {}),
      ...(input.screenshot_group_id
        ? { screenshot_group_id: input.screenshot_group_id }
        : {}),
      ...(input.source_order_id
        ? { source_order_id: input.source_order_id }
        : {}),
      ...(input.is_group_order ? { is_group_order: true } : {}),
    };
    try {
      return await apiRequest<TripTransaction>(
        `/api/v1/trips/${encodeURIComponent(tripId)}/transactions`,
        {
          method: "POST",
          body: JSON.stringify(body),
        },
      );
    } catch (err) {
      if (isDuplicateTransactionError(err)) {
        throw new DuplicateTransactionError(
          err instanceof Error ? err.message : undefined,
        );
      }
      throw err;
    }
  },

  updateTripTransaction(
    tripId: string,
    txnId: string,
    input: UpsertTripTransactionRequest,
  ): Promise<TripTransaction> {
    return apiRequest<TripTransaction>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/transactions/${encodeURIComponent(txnId)}`,
      {
        method: "PUT",
        body: JSON.stringify(input),
      },
    );
  },

  deleteTripTransaction(tripId: string, txnId: string): Promise<void> {
    return apiRequest<void>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/transactions/${encodeURIComponent(txnId)}`,
      { method: "DELETE" },
    );
  },

  getFxRate(
    tripId: string,
    from: string,
    to: string,
  ): Promise<TripFXRateResponse> {
    const params = new URLSearchParams({
      from: from.trim().toUpperCase(),
      to: to.trim().toUpperCase(),
    });
    return apiRequest<TripFXRateResponse>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/fx?${params.toString()}`,
    );
  },

  listTripBudgets(tripId: string): Promise<TripBudget[]> {
    return apiRequest<TripBudget[]>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/budgets`,
    );
  },

  createTripBudget(
    tripId: string,
    input: UpsertTripBudgetRequest,
  ): Promise<TripBudget> {
    return apiRequest<TripBudget>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/budgets`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
  },

  updateTripBudget(
    tripId: string,
    budgetId: string,
    input: UpsertTripBudgetRequest,
  ): Promise<TripBudget> {
    return apiRequest<TripBudget>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/budgets/${encodeURIComponent(budgetId)}`,
      {
        method: "PUT",
        body: JSON.stringify(input),
      },
    );
  },

  deleteTripBudget(tripId: string, budgetId: string): Promise<void> {
    return apiRequest<void>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/budgets/${encodeURIComponent(budgetId)}`,
      { method: "DELETE" },
    );
  },

  getSettleUp(tripId: string): Promise<SettleUpResponse> {
    return apiRequest<SettleUpResponse>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/settle-up`,
    );
  },

  async exportTrip(
    tripId: string,
    options: TripExportOptions,
  ): Promise<string> {
    const format = options.format ?? "csv";
    const params = new URLSearchParams({ format });
    if (options.from) params.set("from", options.from);
    if (options.to) params.set("to", options.to);
    const res = await apiRequestRaw(
      `/api/v1/trips/${encodeURIComponent(tripId)}/export?${params.toString()}`,
    );
    const filename =
      parseDownloadFilename(res.contentDisposition) ??
      buildTripExportFilename(tripId, format);
    await settingsService.exportTextFile(
      filename,
      resolveExportMimeType(format),
      res.text,
    );
    return filename;
  },
};
