import { useCallback, useEffect, useState } from "react";
import { tripService } from "../services/tripService";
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
      const list = await tripService.listTrips();
      const safe = Array.isArray(list) ? list : [];
      setTrips(safe);

      // Extract any pending invites if surfaced by trips payload with embedded members.
      const invites: PendingTripInviteItem[] = [];
      for (const t of safe) {
        const maybeMembers = (
          t as unknown as { members?: PendingTripInviteItem["member"][] }
        ).members;
        if (!Array.isArray(maybeMembers)) continue;
        for (const m of maybeMembers) {
          if (m.status !== "pending") continue;
          const matchesUser =
            (currentUserId && m.user_id === currentUserId) ||
            (currentUserEmail &&
              m.invited_email &&
              m.invited_email.toLowerCase() === currentUserEmail.toLowerCase());
          if (matchesUser) {
            invites.push({
              trip_id: t.id,
              trip_name: t.name,
              base_currency: t.base_currency,
              start_date: t.start_date,
              member: m,
            });
          }
        }
      }
      setPendingInvites(invites);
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
