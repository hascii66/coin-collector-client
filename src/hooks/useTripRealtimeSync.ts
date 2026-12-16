import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { invalidateOfflineCache } from "../services/apiClient";
import {
  defaultTripRealtimeManager,
  isRealtimeErrorStatus,
  type TripChannelStatus,
  type TripRealtimeManager,
  type TripRealtimeStatus,
} from "../services/tripRealtime";
import { isTempId } from "../utils/offlineQueueEngine";
import { useNetworkStatus } from "./useNetworkStatus";

export const TRIP_POLL_INTERVAL_MS = 30_000;
export const VISIBILITY_REFETCH_THRESHOLD_MS = 30_000;

interface UseTripRealtimeSyncOptions {
  tripId: string | null;
  enabled: boolean;
  cachePrefix: string;
  listenTransactions?: boolean;
  listenMembers?: boolean;
  onRefresh: () => Promise<void>;
  realtimeManager?: TripRealtimeManager;
}

/**
 * Shared subscription, visibility/AppState reconnection, BroadcastChannel polling dedupe,
 * and 30s polling fallback hook for Trip views.
 */
export function useTripRealtimeSync({
  tripId,
  enabled,
  cachePrefix,
  listenTransactions = false,
  listenMembers = false,
  onRefresh,
  realtimeManager = defaultTripRealtimeManager,
}: UseTripRealtimeSyncOptions): TripRealtimeStatus {
  const { isOnline } = useNetworkStatus();
  const [channelStatus, setChannelStatus] =
    useState<TripChannelStatus>("JOINING");
  const [siblingLive, setSiblingLive] = useState(false);
  const [isPollLeader, setIsPollLeader] = useState(true);
  const [isForeground, setIsForeground] = useState(true);

  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;
  const channelStatusRef = useRef(channelStatus);
  channelStatusRef.current = channelStatus;
  const hiddenAtRef = useRef<number | null>(null);
  const pollCandidateRef = useRef<{ onPollLeaderChange: (leader: boolean) => void }>({
    onPollLeaderChange: (leader: boolean) => setIsPollLeader(leader),
  });

  useEffect(() => {
    if (!enabled || !tripId || !isOnline || isTempId(tripId)) {
      setChannelStatus("CLOSED");
      setSiblingLive(false);
      return;
    }
    setChannelStatus("JOINING");
    const handleChange = () => {
      void invalidateOfflineCache(cachePrefix).finally(() => {
        void refreshRef.current();
      });
    };
    return realtimeManager.subscribeTripRealtime(tripId, {
      onTransactionsChange: listenTransactions ? handleChange : undefined,
      onMembersChange: listenMembers ? handleChange : undefined,
      onStatus: setChannelStatus,
      onSiblingLive: setSiblingLive,
    });
  }, [enabled, tripId, isOnline, cachePrefix, listenTransactions, listenMembers, realtimeManager]);

  // Pause polling fallback timers while hidden/backgrounded; refetch + reconnect when returning after >30s.
  useEffect(() => {
    if (!enabled || !tripId || isTempId(tripId)) return;

    const handleHidden = () => {
      if (hiddenAtRef.current === null) {
        hiddenAtRef.current = Date.now();
      }
      setIsForeground(false);
    };

    const handleVisible = () => {
      const hiddenDuration =
        hiddenAtRef.current !== null ? Date.now() - hiddenAtRef.current : 0;
      hiddenAtRef.current = null;
      setIsForeground(true);
      if (hiddenDuration > VISIBILITY_REFETCH_THRESHOLD_MS) {
        if (isOnline) {
          if (channelStatusRef.current === "CLOSED") {
            realtimeManager.reconnectTripRealtime(tripId);
          }
          void invalidateOfflineCache(cachePrefix).finally(() => {
            void refreshRef.current();
          });
        } else {
          void refreshRef.current();
        }
      }
    };

    if (
      Platform.OS === "web" &&
      typeof document !== "undefined" &&
      typeof document.addEventListener === "function"
    ) {
      if (document.visibilityState === "hidden") {
        handleHidden();
      }
      const onVisChange = () => {
        if (document.visibilityState === "hidden") handleHidden();
        else handleVisible();
      };
      document.addEventListener("visibilitychange", onVisChange);
      return () => document.removeEventListener("visibilitychange", onVisChange);
    }

    if (AppState && typeof AppState.addEventListener === "function") {
      if (AppState.currentState && AppState.currentState !== "active") {
        handleHidden();
      }
      const sub = AppState.addEventListener("change", (nextState) => {
        if (nextState === "active") handleVisible();
        else handleHidden();
      });
      return () => sub.remove();
    }
    return undefined;
  }, [enabled, tripId, isOnline, cachePrefix, realtimeManager]);

  // Elect at most one foreground poller across sibling tabs & same-tab hooks.
  useEffect(() => {
    if (!enabled || !tripId || isTempId(tripId)) {
      setIsPollLeader(false);
      return;
    }
    const wantsPoll =
      isForeground &&
      (!isOnline || (isRealtimeErrorStatus(channelStatus) && !siblingLive));
    const candidate = pollCandidateRef.current;
    realtimeManager.setPollingCandidate(tripId, candidate, wantsPoll);
    return () => {
      realtimeManager.setPollingCandidate(tripId, candidate, false);
    };
  }, [enabled, tripId, isOnline, channelStatus, siblingLive, isForeground, realtimeManager]);

  // 30s polling fallback when channel errors/closes (only on elected leader tab) or device is offline,
  // paused when tab/app is hidden to save quota.
  useEffect(() => {
    if (!enabled || !tripId || isTempId(tripId) || !isForeground || !isPollLeader) return;
    const siblingCoversPolling = isOnline && siblingLive;
    const needsPolling =
      !isOnline ||
      (isRealtimeErrorStatus(channelStatus) && !siblingCoversPolling);
    if (!needsPolling) return;

    const timer = setInterval(() => {
      if (isOnline) {
        void invalidateOfflineCache(cachePrefix).finally(() => {
          void refreshRef.current();
        });
      } else {
        void refreshRef.current();
      }
    }, TRIP_POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [
    enabled,
    tripId,
    isOnline,
    channelStatus,
    siblingLive,
    isForeground,
    isPollLeader,
    cachePrefix,
  ]);

  if (!isOnline || !tripId || isTempId(tripId)) {
    return "offline";
  }
  if (channelStatus === "SUBSCRIBED") {
    return "live";
  }
  if (isRealtimeErrorStatus(channelStatus) && siblingLive) {
    return "live_other_tab";
  }
  return "polling";
}
