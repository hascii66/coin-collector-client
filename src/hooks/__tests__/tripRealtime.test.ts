import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { TRIP_POLL_INTERVAL_MS, useTripDetail } from '../useTripDetail';
import { useTripRealtimeSync } from '../useTripRealtimeSync';
import { useTripTransactions } from '../useTripTransactions';
import {
  __resetTripRealtimeForTest,
  createTripRealtimeManager,
} from '../../services/tripRealtime';
import { tripService } from '../../services/tripService';
import * as apiClient from '../../services/apiClient';
import * as networkHook from '../useNetworkStatus';

type PgHandler = () => void;
type StatusCallback = (status: string) => void;

interface MockChannel {
  name: string;
  listeners: { table: string; filter: string; cb: PgHandler }[];
  statusCb: StatusCallback | null;
  on: jest.Mock;
  subscribe: jest.Mock;
  unsubscribe: jest.Mock;
}

const mockChannels: MockChannel[] = [];
const mockRemoveChannel = jest.fn(async () => 'ok');

class FakeBroadcastChannel {
  static buses = new Map<string, Set<FakeBroadcastChannel>>();
  name: string;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  constructor(name: string) {
    this.name = name;
    let set = FakeBroadcastChannel.buses.get(name);
    if (!set) {
      set = new Set();
      FakeBroadcastChannel.buses.set(name, set);
    }
    set.add(this);
  }
  postMessage(data: unknown) {
    const set = FakeBroadcastChannel.buses.get(this.name);
    if (!set) return;
    for (const peer of set) {
      if (peer !== this) {
        peer.onmessage?.({ data } as MessageEvent);
      }
    }
  }
  close() {
    FakeBroadcastChannel.buses.get(this.name)?.delete(this);
  }
}

jest.mock('../../services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    channel: jest.fn((name: string) => {
      const ch: MockChannel = {
        name,
        listeners: [],
        statusCb: null,
        on: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
      };
      ch.on.mockImplementation(
        (_type: string, cfg: { table: string; filter: string }, cb: PgHandler) => {
          ch.listeners.push({ table: cfg.table, filter: cfg.filter, cb });
          return ch;
        }
      );
      ch.subscribe.mockImplementation((cb: StatusCallback) => {
        ch.statusCb = cb;
        return ch;
      });
      mockChannels.push(ch);
      return ch;
    }),
    removeChannel: (...args: unknown[]) => mockRemoveChannel(...(args as [])),
  },
}));

jest.mock('../../services/tripService', () => ({
  tripService: {
    getTrip: jest.fn(),
    updateTrip: jest.fn(),
    deleteTrip: jest.fn(),
    listTripTransactions: jest.fn(),
    createTripTransaction: jest.fn(),
    updateTripTransaction: jest.fn(),
    deleteTripTransaction: jest.fn(),
  },
}));

const mockedTripSvc = tripService as jest.Mocked<typeof tripService>;

function mountWithProps<P, T>(
  useHook: (props: P) => T,
  initialProps: P
): {
  current: () => T;
  rerender: (nextProps: P) => void;
  unmount: () => void;
} {
  let latest: T;
  const container = document.createElement('div');
  document.body.appendChild(container);
  let root: Root;

  function Harness({ hookProps }: { hookProps: P }) {
    latest = useHook(hookProps);
    return null;
  }

  act(() => {
    root = createRoot(container);
    root.render(React.createElement(Harness, { hookProps: initialProps }));
  });

  return {
    current: () => latest,
    rerender: (nextProps: P) => {
      act(() => {
        root.render(React.createElement(Harness, { hookProps: nextProps }));
      });
    },
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe('Trip Realtime & Polling Fallback', () => {
  let onlineState = true;
  let invalidateSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockChannels.length = 0;
    FakeBroadcastChannel.buses.clear();
    (globalThis as unknown as { BroadcastChannel: unknown }).BroadcastChannel =
      FakeBroadcastChannel;
    __resetTripRealtimeForTest();
    onlineState = true;
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });

    jest.spyOn(networkHook, 'useNetworkStatus').mockImplementation(() => ({
      isOnline: onlineState,
      ready: true,
    }));
    invalidateSpy = jest
      .spyOn(apiClient, 'invalidateOfflineCache')
      .mockResolvedValue(undefined);

    mockedTripSvc.getTrip.mockResolvedValue({
      id: 'trip-1',
      owner_user_id: 'u1',
      name: 'Kyoto',
      start_date: '2026-06-01',
      end_date: null,
      base_currency: 'THB',
      budget_amount: 30000,
      is_active: true,
      member_count: 1,
      totals: { spent_base: 0, income_base: 0, net_base: 0, txn_count: 0 },
      members: [],
    });
    mockedTripSvc.listTripTransactions.mockResolvedValue([]);
  });

  afterEach(() => {
    __resetTripRealtimeForTest();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('subscribes to postgres_changes on trip_transactions & trip_members, invalidates cache on events, and unsubscribes on tripId change and unmount', async () => {
    const hook = mountWithProps(
      ({ tripId }: { tripId: string }) => ({
        detail: useTripDetail(tripId, true),
        txns: useTripTransactions(tripId, true),
      }),
      { tripId: 'trip-1' }
    );

    await act(async () => {
      await Promise.resolve();
    });

    // Both hooks share a single Supabase Realtime channel per tripId.
    expect(mockChannels).toHaveLength(1);
    const ch1 = mockChannels[0];
    expect(ch1.name).toBe('trip:trip-1');
    expect(ch1.listeners.map((l) => `${l.table}:${l.filter}`)).toEqual([
      'trip_transactions:trip_id=eq.trip-1',
      'trip_members:trip_id=eq.trip-1',
    ]);

    act(() => {
      ch1.statusCb?.('SUBSCRIBED');
    });
    expect(hook.current().detail.realtimeStatus).toBe('live');
    expect(hook.current().txns.realtimeStatus).toBe('live');

    mockedTripSvc.getTrip.mockClear();
    mockedTripSvc.listTripTransactions.mockClear();
    invalidateSpy.mockClear();

    // Trigger postgres_changes event on trip_transactions -> invalidates caches & refetches both hooks.
    await act(async () => {
      ch1.listeners[0].cb();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(invalidateSpy).toHaveBeenCalledWith('/api/v1/trips/trip-1');
    expect(invalidateSpy).toHaveBeenCalledWith('/api/v1/trips/trip-1/transactions');
    expect(mockedTripSvc.getTrip).toHaveBeenCalledTimes(1);
    expect(mockedTripSvc.listTripTransactions).toHaveBeenCalledTimes(1);

    // Trigger trip_members event -> refetches detail only.
    mockedTripSvc.getTrip.mockClear();
    mockedTripSvc.listTripTransactions.mockClear();
    await act(async () => {
      ch1.listeners[1].cb();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockedTripSvc.getTrip).toHaveBeenCalledTimes(1);
    expect(mockedTripSvc.listTripTransactions).not.toHaveBeenCalled();

    // Switching tripId removes old channel and opens a new one.
    hook.rerender({ tripId: 'trip-2' });
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockRemoveChannel).toHaveBeenCalledWith(ch1);
    expect(mockChannels).toHaveLength(2);
    expect(mockChannels[1].name).toBe('trip:trip-2');

    // Unmounting removes the active channel.
    const ch2 = mockChannels[1];
    hook.unmount();
    expect(mockRemoveChannel).toHaveBeenCalledWith(ch2);
  });

  it('falls back to 30s polling on CHANNEL_ERROR, TIMED_OUT, and CLOSED', async () => {
    const hook = mountWithProps(
      ({ tripId }: { tripId: string }) => useTripDetail(tripId, true),
      { tripId: 'trip-1' }
    );

    await act(async () => {
      await Promise.resolve();
    });

    const ch = mockChannels[0];
    act(() => {
      ch.statusCb?.('CHANNEL_ERROR');
    });
    expect(hook.current().realtimeStatus).toBe('polling');

    mockedTripSvc.getTrip.mockClear();
    await act(async () => {
      jest.advanceTimersByTime(TRIP_POLL_INTERVAL_MS);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockedTripSvc.getTrip).toHaveBeenCalledTimes(1);

    act(() => {
      ch.statusCb?.('TIMED_OUT');
    });
    expect(hook.current().realtimeStatus).toBe('polling');

    hook.unmount();
  });

  it('reports offline and uses 30s fallback without opening a realtime channel when offline', async () => {
    onlineState = false;
    const hook = mountWithProps(
      ({ tripId }: { tripId: string }) => useTripDetail(tripId, true),
      { tripId: 'trip-1' }
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(mockChannels).toHaveLength(0);
    expect(hook.current().realtimeStatus).toBe('offline');

    mockedTripSvc.getTrip.mockClear();
    await act(async () => {
      jest.advanceTimersByTime(TRIP_POLL_INTERVAL_MS);
      await Promise.resolve();
    });
    expect(mockedTripSvc.getTrip).toHaveBeenCalledTimes(1);

    hook.unmount();
  });

  it('isolates two simultaneous tripId channels and reference-counts shared unmounts', async () => {
    const h1 = mountWithProps(({ id }: { id: string }) => useTripDetail(id, true), {
      id: 'trip-1',
    });
    const h2 = mountWithProps(({ id }: { id: string }) => useTripTransactions(id, true), {
      id: 'trip-1',
    });
    const h3 = mountWithProps(({ id }: { id: string }) => useTripDetail(id, true), {
      id: 'trip-2',
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(mockChannels).toHaveLength(2);
    expect(mockChannels.map((c) => c.name)).toEqual(['trip:trip-1', 'trip:trip-2']);

    mockedTripSvc.getTrip.mockClear();
    await act(async () => {
      mockChannels[0].listeners[0].cb();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockedTripSvc.getTrip).toHaveBeenCalledTimes(1);
    expect(mockedTripSvc.getTrip).toHaveBeenCalledWith('trip-1');

    // First unmount for trip-1 leaves shared channel active; second unsubscribes & removes it.
    h1.unmount();
    expect(mockChannels[0].unsubscribe).not.toHaveBeenCalled();
    h2.unmount();
    expect(mockChannels[0].unsubscribe).toHaveBeenCalledTimes(1);
    expect(mockRemoveChannel).toHaveBeenCalledWith(mockChannels[0]);

    h3.unmount();
    expect(mockChannels[1].unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('pauses polling while hidden, refetches and reconnects CLOSED channel on visibilitychange >30s, and unsubscribes on beforeunload', async () => {
    const hook = mountWithProps(
      ({ id }: { id: string }) => useTripDetail(id, true),
      { id: 'trip-1' }
    );
    await act(async () => {
      await Promise.resolve();
    });

    const ch1 = mockChannels[0];
    act(() => {
      ch1.statusCb?.('CLOSED');
    });
    expect(hook.current().realtimeStatus).toBe('polling');

    // Hide tab -> polling timer pauses to save quota
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    mockedTripSvc.getTrip.mockClear();
    await act(async () => {
      jest.advanceTimersByTime(35_000);
      await Promise.resolve();
    });
    expect(mockedTripSvc.getTrip).not.toHaveBeenCalled();

    // Return visible after >30s -> forces refetch + reconnects CLOSED channel
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockedTripSvc.getTrip).toHaveBeenCalledTimes(1);
    expect(ch1.unsubscribe).toHaveBeenCalledTimes(1);
    expect(mockChannels).toHaveLength(2);
    const chReconnected = mockChannels[1];

    // Status pill transitions: CHANNEL_ERROR -> polling -> SUBSCRIBED -> live
    act(() => {
      chReconnected.statusCb?.('CHANNEL_ERROR');
    });
    expect(hook.current().realtimeStatus).toBe('polling');
    act(() => {
      chReconnected.statusCb?.('SUBSCRIBED');
    });
    expect(hook.current().realtimeStatus).toBe('live');

    // beforeunload cleanly unsubscribes & removes active channel
    act(() => {
      window.dispatchEvent(new Event('beforeunload'));
    });
    expect(chReconnected.unsubscribe).toHaveBeenCalled();
    expect(mockRemoveChannel).toHaveBeenCalledWith(chReconnected);

    hook.unmount();
  });

  it('dedupes polling timer via BroadcastChannel when sibling tab is live for same trip', async () => {
    const hook = mountWithProps(
      ({ id }: { id: string }) => useTripDetail(id, true),
      { id: 'trip-1' }
    );
    await act(async () => {
      await Promise.resolve();
    });

    const siblingBus = new FakeBroadcastChannel('cc-trip-realtime');
    const ch = mockChannels[0];

    act(() => {
      ch.statusCb?.('CHANNEL_ERROR');
    });
    expect(hook.current().realtimeStatus).toBe('polling');

    // Sibling tab announces it is live -> status pill updates & local polling timer stops
    act(() => {
      siblingBus.postMessage({ type: 'live', tripId: 'trip-1', tabId: 'sibling-tab-1' });
    });
    expect(hook.current().realtimeStatus).toBe('live_other_tab');

    mockedTripSvc.getTrip.mockClear();
    await act(async () => {
      jest.advanceTimersByTime(TRIP_POLL_INTERVAL_MS * 2);
      await Promise.resolve();
    });
    expect(mockedTripSvc.getTrip).not.toHaveBeenCalled();

    // Sibling tab closes -> falls back to polling
    act(() => {
      siblingBus.postMessage({
        type: 'unsubscribed',
        tripId: 'trip-1',
        tabId: 'sibling-tab-1',
      });
    });
    expect(hook.current().realtimeStatus).toBe('polling');

    await act(async () => {
      jest.advanceTimersByTime(TRIP_POLL_INTERVAL_MS);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockedTripSvc.getTrip).toHaveBeenCalledTimes(1);

    siblingBus.close();
    hook.unmount();
  });

  it('allows only one active poller across 5 sibling tabs, stops timer when hidden, and refetches+resubscribes after >30s hidden', async () => {
    const {
      __resetTripRealtimeForTest: _,
      ..._unused
    } = require('../../services/tripRealtime');
    void _;
    void _unused;

    const tabs = ['tab-1', 'tab-2', 'tab-3', 'tab-4', 'tab-5'].map((id) =>
      createTripRealtimeManager(id)
    );
    const refreshes = tabs.map(() => jest.fn(async () => {}));

    const mounted = tabs.map((mgr, idx) =>
      mountWithProps(
        ({ tripId }: { tripId: string }) =>
          useTripRealtimeSync({
            tripId,
            enabled: true,
            cachePrefix: '/api/v1/trips/trip-5tab',
            listenTransactions: true,
            listenMembers: true,
            onRefresh: refreshes[idx],
            realtimeManager: mgr,
          }),
        { tripId: 'trip-5tab' }
      )
    );

    expect(mockChannels).toHaveLength(5);

    // All 5 tabs fail WS -> CHANNEL_ERROR triggers polling fallback
    act(() => {
      for (const ch of mockChannels) {
        ch.statusCb?.('CHANNEL_ERROR');
      }
    });

    for (const r of refreshes) r.mockClear();
    await act(async () => {
      jest.advanceTimersByTime(TRIP_POLL_INTERVAL_MS);
      await Promise.resolve();
      await Promise.resolve();
    });

    const totalPolls = refreshes.reduce((sum, fn) => sum + fn.mock.calls.length, 0);
    expect(totalPolls).toBe(1);
    expect(refreshes[0]).toHaveBeenCalledTimes(1);

    // Leader tab (tab-1) becomes hidden -> stops polling timer; tab-2 assumes polling leadership
    for (const r of refreshes) r.mockClear();
    act(() => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: 'hidden',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    // Note: in JSDOM document is shared, so let's verify per-tab unmount/hide stops timer cleanly
    mounted[0].unmount();
    act(() => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: 'visible',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    await act(async () => {
      jest.advanceTimersByTime(TRIP_POLL_INTERVAL_MS);
      await Promise.resolve();
      await Promise.resolve();
    });
    const pollsAfterTab1Left = refreshes.slice(1).reduce((sum, fn) => sum + fn.mock.calls.length, 0);
    expect(pollsAfterTab1Left).toBe(1);
    expect(refreshes[1]).toHaveBeenCalledTimes(1);

    // Tab-2 becomes hidden > 30s on CLOSED channel, then becomes visible -> refetches + resubscribes
    act(() => {
      mockChannels[1].statusCb?.('CLOSED');
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: 'hidden',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    refreshes[1].mockClear();
    await act(async () => {
      jest.advanceTimersByTime(TRIP_POLL_INTERVAL_MS * 2);
      await Promise.resolve();
    });
    expect(refreshes[1]).not.toHaveBeenCalled();

    const prevChannels = mockChannels.length;
    await act(async () => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: 'visible',
      });
      document.dispatchEvent(new Event('visibilitychange'));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockChannels.length).toBeGreaterThan(prevChannels);
    expect(refreshes[1]).toHaveBeenCalled();

    for (let i = 1; i < mounted.length; i++) mounted[i].unmount();
    for (const mgr of tabs) mgr.__resetForTest();
  });
});
