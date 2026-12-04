import { apiRequest } from "./apiClient";
import type {
  PendingTripInviteItem,
  Trip,
  TripDetail,
  TripFXRateResponse,
  TripInvite,
  TripMember,
  TripSummary,
  TripTransaction,
  UpsertTripRequest,
  UpsertTripTransactionRequest,
} from "../types/trip";

export const tripService = {
  listTrips(): Promise<TripSummary[]> {
    return apiRequest<TripSummary[]>("/api/v1/trips");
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

  createTripTransaction(
    tripId: string,
    input: UpsertTripTransactionRequest,
  ): Promise<TripTransaction> {
    return apiRequest<TripTransaction>(
      `/api/v1/trips/${encodeURIComponent(tripId)}/transactions`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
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
};
