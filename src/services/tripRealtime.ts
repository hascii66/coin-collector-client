import type { RealtimeChannel } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';
import { isTempId } from '../utils/offlineQueueEngine';

export type TripChannelStatus =
  | 'JOINING'
  | 'SUBSCRIBED'
  | 'CHANNEL_ERROR'
  | 'TIMED_OUT'
  | 'CLOSED';

/**
 * Status pill state machine per tab/device:
 * - 'offline': device offline or viewing an unsynced optimistic temp tripId (no WS opened; local/poll only).
 * - 'live': this tab's own Supabase Realtime channel is 'SUBSCRIBED'.
 * - 'live_other_tab': Web BroadcastChannel indicates another browser tab is live for this tripId,
 *   so this tab skips its duplicate polling fallback timer (WebSockets themselves are still per-tab).
 * - 'polling': channel is JOINING/CHANNEL_ERROR/TIMED_OUT/CLOSED with no live sibling tab -> 30s REST poll
 *   while foregrounded (paused when hidden/backgrounded to save quota).
 *
 * Cross-tab / multi-device & polling leader-election rules:
 * - Same tab, multiple mounted hooks/views -> share one channel in `activeChannels` via reference counting,
 *   and only the earliest active foreground candidate runs the 30s poll timer.
 * - Same browser, multiple tabs -> cross-tab WS sharing is NOT attempted; each tab opens its own
 *   Supabase client & channel relying on RLS + Postgres broadcast. When multiple tabs fall back to
 *   polling for the same tripId, BroadcastChannel('cc-trip-realtime') runs deterministic
 *   lowest-`tabId` leader election among active foreground candidates (`poll_claim` / `poll_release` / `poll_query`).
 *   Hidden tabs immediately release leadership so the next-lowest visible tab promotes cleanly.
 */
export type TripRealtimeStatus = 'live' | 'live_other_tab' | 'polling' | 'offline';

export interface TripRealtimeHandlers {
  onTransactionsChange?: () => void;
  onMembersChange?: () => void;
  onStatus?: (status: TripChannelStatus) => void;
  onSiblingLive?: (hasLiveSibling: boolean) => void;
  onPollLeaderChange?: (isLeader: boolean) => void;
}

interface ChannelEntry {
  channel: RealtimeChannel;
  handlers: Set<TripRealtimeHandlers>;
  lastStatus: TripChannelStatus;
}

interface BroadcastPayload {
  type:
    | 'live'
    | 'unsubscribed'
    | 'query'
    | 'change'
    | 'poll_claim'
    | 'poll_release'
    | 'poll_query';
  tripId: string;
  tabId: string;
  table?: 'trip_transactions' | 'trip_members';
}

const BROADCAST_CHANNEL_NAME = 'cc-trip-realtime';

export function isRealtimeErrorStatus(status: TripChannelStatus): boolean {
  return status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED';
}

export interface TripRealtimeManager {
  tabId: string;
  subscribeTripRealtime: (tripId: string, handlers: TripRealtimeHandlers) => () => void;
  setPollingCandidate: (
    tripId: string,
    handlers: TripRealtimeHandlers,
    candidate: boolean
  ) => void;
  reconnectTripRealtime: (tripId: string) => boolean;
  cleanupAllTripRealtime: () => void;
  __resetForTest: () => void;
}

export function createTripRealtimeManager(customTabId?: string): TripRealtimeManager {
  const activeChannels = new Map<string, ChannelEntry>();
  const siblingLiveTabs = new Map<string, Set<string>>();
  const siblingPollTabs = new Map<string, Set<string>>();
  const pollCandidatesByTrip = new Map<string, Set<TripRealtimeHandlers>>();

  let tabId = customTabId ?? `tab-${Math.random().toString(36).slice(2, 10)}`;
  let coordinatorChannel: BroadcastChannel | null = null;
  let unloadListenerAttached = false;

  const hasLiveSibling = (tripId: string): boolean => {
    const peers = siblingLiveTabs.get(tripId);
    return Boolean(peers && peers.size > 0);
  };

  const computeIsTabPollLeader = (tripId: string): boolean => {
    const candidates = pollCandidatesByTrip.get(tripId);
    if (!candidates || candidates.size === 0 || hasLiveSibling(tripId)) {
      return false;
    }
    const peers = siblingPollTabs.get(tripId);
    if (!peers || peers.size === 0) return true;
    for (const peerId of peers) {
      if (peerId < tabId) {
        return false;
      }
    }
    return true;
  };

  const notifyPollLeadership = (tripId: string): void => {
    const candidates = pollCandidatesByTrip.get(tripId);
    if (!candidates || candidates.size === 0) return;
    const isTabLeader = computeIsTabPollLeader(tripId);
    let assigned = false;
    for (const h of candidates) {
      const ownsTimer: boolean = isTabLeader && !assigned;
      if (ownsTimer) assigned = true;
      h.onPollLeaderChange?.(ownsTimer);
    }
  };

  const notifySiblingLive = (tripId: string): void => {
    const entry = activeChannels.get(tripId);
    if (entry) {
      const live = hasLiveSibling(tripId);
      for (const h of entry.handlers) {
        h.onSiblingLive?.(live);
      }
    }
    notifyPollLeadership(tripId);
  };

  const postBroadcast = (msg: Omit<BroadcastPayload, 'tabId'>): void => {
    if (!coordinatorChannel) return;
    try {
      coordinatorChannel.postMessage({ ...msg, tabId } satisfies BroadcastPayload);
    } catch {
      // Ignore closed BroadcastChannel errors during teardown.
    }
  };

  const handleBroadcastMessage = (ev: MessageEvent<BroadcastPayload>): void => {
    const msg = ev?.data;
    if (!msg || !msg.tripId || msg.tabId === tabId) return;

    if (msg.type === 'live') {
      siblingPollTabs.get(msg.tripId)?.delete(msg.tabId);
      let peers = siblingLiveTabs.get(msg.tripId);
      if (!peers) {
        peers = new Set();
        siblingLiveTabs.set(msg.tripId, peers);
      }
      const prevSize = peers.size;
      peers.add(msg.tabId);
      if (peers.size !== prevSize) {
        notifySiblingLive(msg.tripId);
      }
      return;
    }

    if (msg.type === 'unsubscribed') {
      const livePeers = siblingLiveTabs.get(msg.tripId);
      const removedLive = Boolean(livePeers && livePeers.delete(msg.tabId));
      if (livePeers && livePeers.size === 0) {
        siblingLiveTabs.delete(msg.tripId);
      }
      const pollPeers = siblingPollTabs.get(msg.tripId);
      const removedPoll = Boolean(pollPeers && pollPeers.delete(msg.tripId));
      if (pollPeers && pollPeers.size === 0) {
        siblingPollTabs.delete(msg.tripId);
      }
      if (removedLive) notifySiblingLive(msg.tripId);
      else if (removedPoll) notifyPollLeadership(msg.tripId);
      return;
    }

    if (msg.type === 'poll_claim') {
      let peers = siblingPollTabs.get(msg.tripId);
      if (!peers) {
        peers = new Set();
        siblingPollTabs.set(msg.tripId, peers);
      }
      const prevSize = peers.size;
      peers.add(msg.tabId);
      if (peers.size !== prevSize) {
        notifyPollLeadership(msg.tripId);
      }
      return;
    }

    if (msg.type === 'poll_release') {
      const peers = siblingPollTabs.get(msg.tripId);
      if (peers && peers.delete(msg.tabId)) {
        if (peers.size === 0) {
          siblingPollTabs.delete(msg.tripId);
        }
        notifyPollLeadership(msg.tripId);
      }
      return;
    }

    if (msg.type === 'poll_query') {
      const candidates = pollCandidatesByTrip.get(msg.tripId);
      if (candidates && candidates.size > 0) {
        postBroadcast({ type: 'poll_claim', tripId: msg.tripId });
      }
      return;
    }

    if (msg.type === 'query') {
      const entry = activeChannels.get(msg.tripId);
      if (entry && entry.lastStatus === 'SUBSCRIBED') {
        postBroadcast({ type: 'live', tripId: msg.tripId });
      }
      const candidates = pollCandidatesByTrip.get(msg.tripId);
      if (candidates && candidates.size > 0) {
        postBroadcast({ type: 'poll_claim', tripId: msg.tripId });
      }
      return;
    }

    if (msg.type === 'change') {
      const entry = activeChannels.get(msg.tripId);
      if (!entry) return;
      for (const h of entry.handlers) {
        if (msg.table === 'trip_members') h.onMembersChange?.();
        else h.onTransactionsChange?.();
      }
    }
  };

  const closeChannelInstance = (ch: RealtimeChannel): void => {
    try {
      const maybeUnsub = (ch as unknown as { unsubscribe?: () => unknown }).unsubscribe;
      if (typeof maybeUnsub === 'function') {
        void maybeUnsub.call(ch);
      }
    } catch {
      // Safe fallback if mock/client rejects during unload.
    }
    void supabase.removeChannel(ch);
  };

  const cleanupAllTripRealtime = (): void => {
    for (const [tripId, entry] of activeChannels.entries()) {
      postBroadcast({ type: 'unsubscribed', tripId });
      postBroadcast({ type: 'poll_release', tripId });
      closeChannelInstance(entry.channel);
    }
    activeChannels.clear();
    pollCandidatesByTrip.clear();
  };

  const ensureCoordinator = (): void => {
    if (!coordinatorChannel && typeof BroadcastChannel === 'function') {
      try {
        coordinatorChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        coordinatorChannel.onmessage = handleBroadcastMessage;
      } catch {
        coordinatorChannel = null;
      }
    }
    if (!unloadListenerAttached && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('beforeunload', cleanupAllTripRealtime);
      unloadListenerAttached = true;
    }
  };

  const attachAndSubscribeChannel = (tripId: string, entry: ChannelEntry): void => {
    const ch = supabase.channel(`trip:${tripId}`);
    entry.channel = ch;
    entry.lastStatus = 'JOINING';
    for (const h of entry.handlers) {
      h.onStatus?.('JOINING');
    }

    ch.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'trip_transactions',
        filter: `trip_id=eq.${tripId}`,
      },
      () => {
        for (const h of entry.handlers) {
          h.onTransactionsChange?.();
        }
        postBroadcast({ type: 'change', tripId, table: 'trip_transactions' });
      }
    )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trip_members',
          filter: `trip_id=eq.${tripId}`,
        },
        () => {
          for (const h of entry.handlers) {
            h.onMembersChange?.();
          }
          postBroadcast({ type: 'change', tripId, table: 'trip_members' });
        }
      )
      .subscribe((status) => {
        const nextStatus = status as TripChannelStatus;
        entry.lastStatus = nextStatus;
        if (nextStatus === 'SUBSCRIBED') {
          postBroadcast({ type: 'live', tripId });
        } else if (isRealtimeErrorStatus(nextStatus)) {
          postBroadcast({ type: 'unsubscribed', tripId });
        }
        for (const h of entry.handlers) {
          h.onStatus?.(nextStatus);
        }
      });
  };

  const setPollingCandidate = (
    tripId: string,
    handlers: TripRealtimeHandlers,
    candidate: boolean
  ): void => {
    if (!tripId || isTempId(tripId)) {
      handlers.onPollLeaderChange?.(false);
      return;
    }
    ensureCoordinator();

    let candidates = pollCandidatesByTrip.get(tripId);
    if (candidate) {
      const wasEmpty = !candidates || candidates.size === 0;
      if (!candidates) {
        candidates = new Set();
        pollCandidatesByTrip.set(tripId, candidates);
      }
      candidates.add(handlers);
      if (wasEmpty) {
        postBroadcast({ type: 'poll_claim', tripId });
        postBroadcast({ type: 'poll_query', tripId });
      }
      notifyPollLeadership(tripId);
    } else {
      if (candidates && candidates.delete(handlers)) {
        handlers.onPollLeaderChange?.(false);
        if (candidates.size === 0) {
          pollCandidatesByTrip.delete(tripId);
          postBroadcast({ type: 'poll_release', tripId });
        } else {
          notifyPollLeadership(tripId);
        }
      } else {
        handlers.onPollLeaderChange?.(false);
      }
    }
  };

  const subscribeTripRealtime = (
    tripId: string,
    handlers: TripRealtimeHandlers
  ): (() => void) => {
    if (!tripId || isTempId(tripId) || !isSupabaseConfigured) {
      handlers.onStatus?.('CHANNEL_ERROR');
      return () => {};
    }

    ensureCoordinator();

    let entry = activeChannels.get(tripId);
    if (!entry) {
      const newEntry: ChannelEntry = {
        channel: null as unknown as RealtimeChannel,
        handlers: new Set([handlers]),
        lastStatus: 'JOINING',
      };
      activeChannels.set(tripId, newEntry);
      entry = newEntry;
      attachAndSubscribeChannel(tripId, newEntry);
    } else {
      entry.handlers.add(handlers);
      if (entry.lastStatus !== 'JOINING') {
        handlers.onStatus?.(entry.lastStatus);
      }
    }

    handlers.onSiblingLive?.(hasLiveSibling(tripId));
    postBroadcast({ type: 'query', tripId });

    const captured = entry;
    return () => {
      captured.handlers.delete(handlers);
      setPollingCandidate(tripId, handlers, false);
      if (captured.handlers.size === 0 && activeChannels.get(tripId) === captured) {
        activeChannels.delete(tripId);
        postBroadcast({ type: 'unsubscribed', tripId });
        closeChannelInstance(captured.channel);
      }
    };
  };

  const reconnectTripRealtime = (tripId: string): boolean => {
    if (!tripId || isTempId(tripId) || !isSupabaseConfigured) return false;
    const entry = activeChannels.get(tripId);
    if (!entry || entry.lastStatus !== 'CLOSED') return false;
    closeChannelInstance(entry.channel);
    attachAndSubscribeChannel(tripId, entry);
    return true;
  };

  const __resetForTest = (): void => {
    cleanupAllTripRealtime();
    siblingLiveTabs.clear();
    siblingPollTabs.clear();
    pollCandidatesByTrip.clear();
    if (coordinatorChannel) {
      try {
        coordinatorChannel.close();
      } catch {
        // Ignore mock close errors.
      }
      coordinatorChannel = null;
    }
    if (unloadListenerAttached && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('beforeunload', cleanupAllTripRealtime);
      unloadListenerAttached = false;
    }
    if (!customTabId) {
      tabId = `tab-${Math.random().toString(36).slice(2, 10)}`;
    }
  };

  return {
    get tabId() {
      return tabId;
    },
    subscribeTripRealtime,
    setPollingCandidate,
    reconnectTripRealtime,
    cleanupAllTripRealtime,
    __resetForTest,
  };
}

export const defaultTripRealtimeManager = createTripRealtimeManager();

export const subscribeTripRealtime = defaultTripRealtimeManager.subscribeTripRealtime;
export const reconnectTripRealtime = defaultTripRealtimeManager.reconnectTripRealtime;
export const cleanupAllTripRealtime = defaultTripRealtimeManager.cleanupAllTripRealtime;
export const __resetTripRealtimeForTest = defaultTripRealtimeManager.__resetForTest;
