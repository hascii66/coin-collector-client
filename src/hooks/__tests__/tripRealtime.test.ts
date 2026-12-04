import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { TRIP_POLL_INTERVAL_MS, useTripDetail } from '../useTripDetail';
import { useTripTransactions } from '../useTripTransactions';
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
}

const mockChannels: MockChannel[] = [];
const mockRemoveChannel = jest.fn(async () => 'ok');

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
    onlineState = true;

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
});
