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
 * Cross-tab / multi-device semantics:
 * - Same tab, multiple mounted hooks/views -> share one channel in `activeChannels` via reference counting.
 * - Same browser, multiple tabs -> cross-tab WS sharing is NOT attempted; each tab opens its own
 *   Supabase client & channel relying on RLS + Postgres broadcast, while BroadcastChannel dedupes
 *   redundant polling timers and reflects live sibling state.
 */
export type TripRealtimeStatus = 'live' | 'live_other_tab' | 'polling' | 'offline';

export interface TripRealtimeHandlers {
  onTransactionsChange?: () => void;
  onMembersChange?: () => void;
  onStatus?: (status: TripChannelStatus) => void;
  onSiblingLive?: (hasLiveSibling: boolean) => void;
}

interface ChannelEntry {
  channel: RealtimeChannel;
  handlers: Set<TripRealtimeHandlers>;
  lastStatus: TripChannelStatus;
}

interface BroadcastPayload {
  type: 'live' | 'unsubscribed' | 'query' | 'change';
  tripId: string;
  tabId: string;
  table?: 'trip_transactions' | 'trip_members';
}

const BROADCAST_CHANNEL_NAME = 'cc-trip-realtime';
const activeChannels = new Map<string, ChannelEntry>();
const siblingLiveTabs = new Map<string, Set<string>>();

let tabId = `tab-${Math.random().toString(36).slice(2, 10)}`;
let coordinatorChannel: BroadcastChannel | null = null;
let unloadListenerAttached = false;

function hasLiveSibling(tripId: string): boolean {
  const peers = siblingLiveTabs.get(tripId);
  return Boolean(peers && peers.size > 0);
}

function notifySiblingLive(tripId: string): void {
  const entry = activeChannels.get(tripId);
  if (!entry) return;
  const live = hasLiveSibling(tripId);
  for (const h of entry.handlers) {
    h.onSiblingLive?.(live);
  }
}

function postBroadcast(msg: Omit<BroadcastPayload, 'tabId'>): void {
  if (!coordinatorChannel) return;
  try {
    coordinatorChannel.postMessage({ ...msg, tabId } satisfies BroadcastPayload);
  } catch {
    // Ignore closed BroadcastChannel errors during teardown.
  }
}

function handleBroadcastMessage(ev: MessageEvent<BroadcastPayload>): void {
  const msg = ev?.data;
  if (!msg || !msg.tripId || msg.tabId === tabId) return;

  if (msg.type === 'live') {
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
    const peers = siblingLiveTabs.get(msg.tripId);
    if (peers && peers.delete(msg.tabId)) {
      if (peers.size === 0) {
        siblingLiveTabs.delete(msg.tripId);
      }
      notifySiblingLive(msg.tripId);
    }
    return;
  }

  if (msg.type === 'query') {
    const entry = activeChannels.get(msg.tripId);
    if (entry && entry.lastStatus === 'SUBSCRIBED') {
      postBroadcast({ type: 'live', tripId: msg.tripId });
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
}

function ensureCoordinator(): void {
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
}

function closeChannelInstance(ch: RealtimeChannel): void {
  try {
    const maybeUnsub = (ch as unknown as { unsubscribe?: () => unknown }).unsubscribe;
    if (typeof maybeUnsub === 'function') {
      void maybeUnsub.call(ch);
    }
  } catch {
    // Safe fallback if mock/client rejects during unload.
  }
  void supabase.removeChannel(ch);
}

function attachAndSubscribeChannel(tripId: string, entry: ChannelEntry): void {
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
}

export function isRealtimeErrorStatus(status: TripChannelStatus): boolean {
  return status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED';
}

export function subscribeTripRealtime(
  tripId: string,
  handlers: TripRealtimeHandlers
): () => void {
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
    if (captured.handlers.size === 0 && activeChannels.get(tripId) === captured) {
      activeChannels.delete(tripId);
      postBroadcast({ type: 'unsubscribed', tripId });
      closeChannelInstance(captured.channel);
    }
  };
}

/**
 * Forces a clean re-subscribe when returning to foreground after a channel dropped to CLOSED.
 */
export function reconnectTripRealtime(tripId: string): boolean {
  if (!tripId || isTempId(tripId) || !isSupabaseConfigured) return false;
  const entry = activeChannels.get(tripId);
  if (!entry || entry.lastStatus !== 'CLOSED') return false;
  closeChannelInstance(entry.channel);
  attachAndSubscribeChannel(tripId, entry);
  return true;
}

/**
 * Unsubscribes and removes every active channel cleanly (called on Web beforeunload).
 */
export function cleanupAllTripRealtime(): void {
  for (const [tripId, entry] of activeChannels.entries()) {
    postBroadcast({ type: 'unsubscribed', tripId });
    closeChannelInstance(entry.channel);
  }
  activeChannels.clear();
}

export function __resetTripRealtimeForTest(): void {
  cleanupAllTripRealtime();
  siblingLiveTabs.clear();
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
  tabId = `tab-${Math.random().toString(36).slice(2, 10)}`;
}
