import { useCallback, useState } from "react";
import { tripService } from "../services/tripService";
import type { TripInvite } from "../types/trip";

export interface TripMembersViewModel {
  busy: boolean;
  error: string | null;
  invite: (email: string) => Promise<TripInvite | null>;
  accept: (memberId: string) => Promise<boolean>;
  decline: (memberId: string) => Promise<boolean>;
  remove: (memberId: string) => Promise<boolean>;
}

export function useTripMembers(
  tripId: string | null,
  onChanged?: () => void,
): TripMembersViewModel {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const invite = useCallback(
    async (email: string): Promise<TripInvite | null> => {
      if (!tripId) return null;
      setBusy(true);
      setError(null);
      try {
        const res = await tripService.inviteMember(tripId, email);
        onChanged?.();
        return res;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to invite member");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [tripId, onChanged],
  );

  const accept = useCallback(
    async (memberId: string): Promise<boolean> => {
      if (!tripId) return false;
      setBusy(true);
      setError(null);
      try {
        await tripService.acceptInvite(tripId, memberId);
        onChanged?.();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to accept invite");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [tripId, onChanged],
  );

  const decline = useCallback(
    async (memberId: string): Promise<boolean> => {
      if (!tripId) return false;
      setBusy(true);
      setError(null);
      try {
        await tripService.declineInvite(tripId, memberId);
        onChanged?.();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to decline invite");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [tripId, onChanged],
  );

  const remove = useCallback(
    async (memberId: string): Promise<boolean> => {
      if (!tripId) return false;
      setBusy(true);
      setError(null);
      try {
        await tripService.removeMember(tripId, memberId);
        onChanged?.();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to remove member");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [tripId, onChanged],
  );

  return { busy, error, invite, accept, decline, remove };
}
