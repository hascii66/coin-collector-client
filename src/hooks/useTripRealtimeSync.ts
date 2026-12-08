import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { invalidateOfflineCache } from "../services/apiClient";
import {
  isRealtimeErrorStatus,
  reconnectTripRealtime,
  subscribeTripRealtime,
  type TripChannelStatus,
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
}: UseTripRealtimeSyncOptions): TripRealtimeStatus {
  const { isOnline } = useNetworkStatus();
  const [channelStatus, setChannelStatus] =
    useState<TripChannelStatus>("JOINING");
  const [siblingLive, setSiblingLive] = useState(false);
  const [isForeground, setIsForeground] = useState(true);

  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;
  const channelStatusRef = useRef(channelStatus);
  channelStatusRef.current = channelStatus;
  const hiddenAtRef = useRef<number | null>(null);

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
    return subscribeTripRealtime(tripId, {
      onTransactionsChange: listenTransactions ? handleChange : undefined,
      onMembersChange: listenMembers ? handleChange : undefined,
      onStatus: setChannelStatus,
      onSiblingLive: setSiblingLive,
    });
  }, [enabled, tripId, isOnline, cachePrefix, listenTransactions, listenMembers]);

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
            reconnectTripRealtime(tripId);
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
  }, [enabled, tripId, isOnline, cachePrefix]);

  // 30s polling fallback when channel errors/closes (unless sibling tab is live) or device is offline,
  // paused when tab/app is hidden to save quota.
  useEffect(() => {
    if (!enabled || !tripId || isTempId(tripId) || !isForeground) return;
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
