import { useCallback, useEffect, useState } from "react";
import { tripService } from "../services/tripService";
import { isInviteActive, isTripEnded } from "./useTripDetail";
import type {
  PendingTripInviteItem,
  Trip,
  TripSummary,
  UpsertTripRequest,
} from "../types/trip";

export interface TripsViewModel {
  trips: TripSummary[];
  pendingInvites: PendingTripInviteItem[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createTrip: (input: UpsertTripRequest) => Promise<Trip | null>;
  acceptInvite: (tripId: string, memberId: string) => Promise<boolean>;
  declineInvite: (tripId: string, memberId: string) => Promise<boolean>;
}

export function useTrips(
  enabled: boolean,
  currentUserId?: string,
  currentUserEmail?: string,
): TripsViewModel {
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [pendingInvites, setPendingInvites] = useState<PendingTripInviteItem[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setTrips([]);
      setPendingInvites([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [list, invitesRes] = await Promise.all([
        tripService.listTrips(),
        tripService
          .listPendingInvites()
          .catch(() => [] as PendingTripInviteItem[]),
      ]);
      const safe = (Array.isArray(list) ? list : [])
        .filter((tr) => tr.is_active !== false)
        .map((tr) => {
          const ended = isTripEnded(tr);
          return {
            ...tr,
            is_ended: ended,
            can_add_transactions:
              typeof tr.can_add_transactions === "boolean"
                ? tr.can_add_transactions && !ended
                : !ended,
          };
        });
      const safeInvites = (Array.isArray(invitesRes) ? invitesRes : []).filter(
        isInviteActive,
      );
      setTrips(safe);
      setPendingInvites(safeInvites);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load trips");
    } finally {
      setLoading(false);
    }
  }, [enabled, currentUserId, currentUserEmail]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createTrip = useCallback(
    async (input: UpsertTripRequest): Promise<Trip | null> => {
      setError(null);
      try {
        const created = await tripService.createTrip(input);
        await refresh();
        return created;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to create trip");
        return null;
      }
    },
    [refresh],
  );

  const acceptInvite = useCallback(
    async (tripId: string, memberId: string): Promise<boolean> => {
      setError(null);
      try {
        await tripService.acceptInvite(tripId, memberId);
        setPendingInvites((prev) =>
          prev.filter((it) => it.member.id !== memberId),
        );
        await refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to accept invite");
        return false;
      }
    },
    [refresh],
  );

  const declineInvite = useCallback(
    async (tripId: string, memberId: string): Promise<boolean> => {
      setError(null);
      try {
        await tripService.declineInvite(tripId, memberId);
        setPendingInvites((prev) =>
          prev.filter((it) => it.member.id !== memberId),
        );
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to decline invite");
        return false;
      }
    },
    [refresh],
  );

  return {
    trips,
    pendingInvites,
    loading,
    error,
    refresh,
    createTrip,
    acceptInvite,
    declineInvite,
  };
}
