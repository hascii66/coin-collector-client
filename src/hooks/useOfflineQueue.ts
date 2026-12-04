import { useCallback, useEffect, useRef, useState } from 'react';
import {
  dismissOfflineToast,
  initOfflineQueue,
  subscribeOfflineQueue,
  subscribeTempIdReconciled,
  syncOfflineQueue,
} from '../services/apiClient';
import { useNetworkStatus } from './useNetworkStatus';
import type { OfflineSyncState } from '../utils/offlineQueueEngine';

export interface OfflineQueueViewModel extends OfflineSyncState {
  isOnline: boolean;
  retrySync: () => Promise<void>;
  dismissToast: () => void;
}

export function useOfflineQueue(
  enabled: boolean,
  onSynced?: () => void,
  onTempIdReconciled?: (tempId: string, realId: string) => void
): OfflineQueueViewModel {
  const { isOnline, ready } = useNetworkStatus();
  const [state, setState] = useState<OfflineSyncState>({
    pendingCount: 0,
    failedCount: 0,
    syncing: false,
    lastSyncedAt: null,
    toastMessage: null,
  });

  const onSyncedRef = useRef(onSynced);
  onSyncedRef.current = onSynced;
  const onReconciledRef = useRef(onTempIdReconciled);
  onReconciledRef.current = onTempIdReconciled;
  const prevOnlineRef = useRef<boolean>(isOnline);

  useEffect(() => {
    void initOfflineQueue();
    const unsubState = subscribeOfflineQueue(setState);
    const unsubReconciled = subscribeTempIdReconciled((tempId, realId) => {
      onReconciledRef.current?.(tempId, realId);
    });
    return () => {
      unsubState();
      unsubReconciled();
    };
  }, []);

  const runSync = useCallback(
    async (manual: boolean) => {
      if (!enabled || !ready || !isOnline) return;
      const res = await syncOfflineQueue(manual);
      if ((res.synced > 0 || res.dropped > 0) && onSyncedRef.current) {
        onSyncedRef.current();
      }
    },
    [enabled, ready, isOnline]
  );

  // Auto-drain queue when network reconnects (after NetInfo ready and auth enabled).
  useEffect(() => {
    if (!enabled || !ready) return;
    const justReconnected = !prevOnlineRef.current && isOnline;
    prevOnlineRef.current = isOnline;
    if (!isOnline) return;

    if (justReconnected) {
      if (state.pendingCount > 0) {
        void runSync(false);
      } else if (onSyncedRef.current) {
        // Resume lazy recurring materialization & refresh stale caches after reconnect.
        onSyncedRef.current();
      }
      return;
    }

    if (state.pendingCount > 0 && state.failedCount === 0 && !state.syncing) {
      void runSync(false);
    }
  }, [enabled, ready, isOnline, state.pendingCount, state.failedCount, state.syncing, runSync]);

  const retrySync = useCallback(async () => {
    await runSync(true);
  }, [runSync]);

  return {
    ...state,
    isOnline,
    retrySync,
    dismissToast: dismissOfflineToast,
  };
}
