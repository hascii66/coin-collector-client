import { useCallback, useState } from "react";
import { tripService } from "../services/tripService";
import type { Trip } from "../types/trip";

export type OwnershipConfirmationAction =
  | { type: "transfer"; newOwnerUserId: string }
  | { type: "leave" }
  | { type: "end" }
  | null;

export interface TripOwnershipViewModel {
  busy: boolean;
  error: string | null;
  confirming: OwnershipConfirmationAction;
  setConfirming: (action: OwnershipConfirmationAction) => void;
  clearError: () => void;
  transferOwnership: (newOwnerUserId: string) => Promise<Trip | null>;
  leaveTrip: () => Promise<boolean>;
  endTrip: () => Promise<Trip | null>;
}

export function useTripOwnership(
  tripId: string | null,
  onMutated?: () => void,
): TripOwnershipViewModel {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] =
    useState<OwnershipConfirmationAction>(null);

  const clearError = useCallback(() => setError(null), []);

  const transferOwnership = useCallback(
    async (newOwnerUserId: string): Promise<Trip | null> => {
      if (!tripId) return null;
      setBusy(true);
      setError(null);
      try {
        const updated = await tripService.transferOwnership(
          tripId,
          newOwnerUserId,
        );
        setConfirming(null);
        onMutated?.();
        return updated;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Failed to transfer ownership",
        );
        return null;
      } finally {
        setBusy(false);
      }
    },
    [tripId, onMutated],
  );

  const leaveTrip = useCallback(async (): Promise<boolean> => {
    if (!tripId) return false;
    setBusy(true);
    setError(null);
    try {
      await tripService.leaveTrip(tripId);
      setConfirming(null);
      onMutated?.();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to leave trip");
      return false;
    } finally {
      setBusy(false);
    }
  }, [tripId, onMutated]);

  const endTrip = useCallback(async (): Promise<Trip | null> => {
    if (!tripId) return null;
    setBusy(true);
    setError(null);
    try {
      const updated = await tripService.endTrip(tripId);
      setConfirming(null);
      onMutated?.();
      return updated;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to end trip");
      return null;
    } finally {
      setBusy(false);
    }
  }, [tripId, onMutated]);

  return {
    busy,
    error,
    confirming,
    setConfirming,
    clearError,
    transferOwnership,
    leaveTrip,
    endTrip,
  };
}
