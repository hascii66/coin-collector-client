import type { RealtimeChannel } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';
import { isTempId } from '../utils/offlineQueueEngine';

export type TripChannelStatus =
  | 'JOINING'
  | 'SUBSCRIBED'
  | 'CHANNEL_ERROR'
  | 'TIMED_OUT'
  | 'CLOSED';

export type TripRealtimeStatus = 'live' | 'polling' | 'offline';

export interface TripRealtimeHandlers {
  onTransactionsChange?: () => void;
  onMembersChange?: () => void;
  onStatus?: (status: TripChannelStatus) => void;
}

interface ChannelEntry {
  channel: RealtimeChannel;
  handlers: Set<TripRealtimeHandlers>;
  lastStatus: TripChannelStatus;
}

const activeChannels = new Map<string, ChannelEntry>();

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

  let entry = activeChannels.get(tripId);
  if (!entry) {
    const channel = supabase.channel(`trip:${tripId}`);
    const newEntry: ChannelEntry = {
      channel,
      handlers: new Set(),
      lastStatus: 'JOINING',
    };
    activeChannels.set(tripId, newEntry);
    entry = newEntry;

    channel
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trip_transactions',
          filter: `trip_id=eq.${tripId}`,
        },
        () => {
          for (const h of newEntry.handlers) {
            h.onTransactionsChange?.();
          }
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
          for (const h of newEntry.handlers) {
            h.onMembersChange?.();
          }
        }
      )
      .subscribe((status) => {
        const nextStatus = status as TripChannelStatus;
        newEntry.lastStatus = nextStatus;
        for (const h of newEntry.handlers) {
          h.onStatus?.(nextStatus);
        }
      });
  }

  entry.handlers.add(handlers);
  if (entry.lastStatus !== 'JOINING') {
    handlers.onStatus?.(entry.lastStatus);
  }

  const captured = entry;
  return () => {
    captured.handlers.delete(handlers);
    if (captured.handlers.size === 0 && activeChannels.get(tripId) === captured) {
      activeChannels.delete(tripId);
      void supabase.removeChannel(captured.channel);
    }
  };
}
