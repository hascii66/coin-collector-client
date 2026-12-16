import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import {
  createMemoryStore,
  createOfflineQueueEngine,
  detectEntityFromPath,
  detectQueueOp,
} from '../../utils/offlineQueueEngine';
import {
  clearOfflineData,
  initOfflineQueue,
  setApiNetworkOnline,
  subscribeOfflineQueue,
  syncOfflineQueue,
} from '../apiClient';
import { tripService } from '../tripService';
import { transactionService } from '../transactionService';
import { SyncStatusBar } from '../../components/SyncStatusBar';
import { LIGHT_THEME } from '../../utils/theme';
import { getTranslations } from '../../utils/i18n';

jest.mock('../supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn(async () => ({
        data: { session: { access_token: 'test-token' } },
      })),
    },
    channel: jest.fn(() => {
      const ch = {
        on: jest.fn(() => ch),
        subscribe: jest.fn(() => ch),
        unsubscribe: jest.fn(),
      };
      return ch;
    }),
    removeChannel: jest.fn(async () => 'ok'),
  },
}));

jest.mock('@expo/vector-icons/Feather', () => {
  const React = require('react');
  return function MockFeather(props: { name: string }) {
    return React.createElement('span', { 'data-icon': props.name });
  };
});

describe('Shared Trips Offline Queue & Reconciliation', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    setApiNetworkOnline(true);
    await initOfflineQueue();
    await clearOfflineData();
  });

  it('detects all 10 trip offline queue op types accurately', () => {
    expect(detectEntityFromPath('/api/v1/trips')).toBe('trips');
    expect(detectQueueOp('POST', '/api/v1/trips', 'trips')).toBe('create_trip');
    expect(detectQueueOp('PUT', '/api/v1/trips/t1', 'trips')).toBe('update_trip');
    expect(detectQueueOp('DELETE', '/api/v1/trips/t1', 'trips')).toBe('delete_trip');
    expect(detectQueueOp('POST', '/api/v1/trips/t1/invite', 'trips')).toBe('invite_trip_member');
    expect(detectQueueOp('POST', '/api/v1/trips/t1/members/m1/accept', 'trips')).toBe(
      'accept_trip_invite'
    );
    expect(detectQueueOp('POST', '/api/v1/trips/t1/members/m1/decline', 'trips')).toBe(
      'decline_trip_invite'
    );
    expect(detectQueueOp('DELETE', '/api/v1/trips/t1/members/m1', 'trips')).toBe(
      'remove_trip_member'
    );
    expect(detectQueueOp('POST', '/api/v1/trips/t1/transactions', 'trips')).toBe(
      'create_trip_transaction'
    );
    expect(detectQueueOp('PUT', '/api/v1/trips/t1/transactions/tx1', 'trips')).toBe(
      'update_trip_transaction'
    );
    expect(detectQueueOp('DELETE', '/api/v1/trips/t1/transactions/tx1', 'trips')).toBe(
      'delete_trip_transaction'
    );
  });

  it('reconciles temp trip_id across subsequent trip transactions and temp trip_transaction_id across update/delete', async () => {
    const store = createMemoryStore();
    const engine = createOfflineQueueEngine(store, { sleep: async () => {} });
    await engine.init();

    const tempTripId = engine.nextTempId(); // "-1"
    await engine.enqueueWrite({
      op: 'create_trip',
      method: 'POST',
      path: '/api/v1/trips',
      payload: { name: 'Offline Trip', start_date: '2026-07-01', base_currency: 'THB' },
      entity: 'trips',
      tempId: tempTripId,
      optimisticRecord: { id: tempTripId, name: 'Offline Trip' },
    });

    const tempTxnId = engine.nextTempId(); // "-2"
    await engine.enqueueWrite({
      op: 'create_trip_transaction',
      method: 'POST',
      path: `/api/v1/trips/${tempTripId}/transactions`,
      payload: {
        type: 'expense',
        currency: 'JPY',
        original_amount: 1000,
        exchange_rate: 0.23,
        note: 'Ramen',
        date: '2026-07-01',
      },
      entity: 'trips',
      tempId: tempTxnId,
      optimisticRecord: { id: tempTxnId, trip_id: tempTripId, base_amount: 230, type: 'expense' },
    });

    await engine.enqueueWrite({
      op: 'update_trip_transaction',
      method: 'PUT',
      path: `/api/v1/trips/${tempTripId}/transactions/${tempTxnId}`,
      payload: {
        type: 'expense',
        currency: 'JPY',
        original_amount: 1200,
        exchange_rate: 0.23,
        note: 'Ramen + Gyoza',
        date: '2026-07-01',
      },
      entity: 'trips',
      optimisticRecord: { id: tempTxnId, base_amount: 276, type: 'expense' },
    });

    await engine.enqueueWrite({
      op: 'delete_trip_transaction',
      method: 'DELETE',
      path: `/api/v1/trips/${tempTripId}/transactions/${tempTxnId}`,
      payload: undefined,
      entity: 'trips',
    });

    const executedPaths: string[] = [];
    const res = await engine.syncQueue(async (item) => {
      executedPaths.push(`${item.op} ${item.path}`);
      if (item.op === 'create_trip') {
        return { status: 201, data: { id: 'trip-uuid-1', name: 'Offline Trip' } };
      }
      if (item.op === 'create_trip_transaction') {
        return { status: 201, data: { id: 'txn-uuid-9', trip_id: 'trip-uuid-1' } };
      }
      if (item.op === 'update_trip_transaction') {
        return { status: 200, data: { id: 'txn-uuid-9', trip_id: 'trip-uuid-1' } };
      }
      return { status: 204 };
    });

    expect(res).toEqual({ synced: 4, dropped: 0, remaining: 0 });
    expect(executedPaths).toEqual([
      'create_trip /api/v1/trips',
      'create_trip_transaction /api/v1/trips/trip-uuid-1/transactions',
      'update_trip_transaction /api/v1/trips/trip-uuid-1/transactions/txn-uuid-9',
      'delete_trip_transaction /api/v1/trips/trip-uuid-1/transactions/txn-uuid-9',
    ]);
  });

  it('drops queued trip transaction with toast on 403 (member removed by owner)', async () => {
    const store = createMemoryStore();
    const engine = createOfflineQueueEngine(store, { sleep: async () => {} });
    await engine.init();

    await engine.enqueueWrite({
      op: 'create_trip_transaction',
      method: 'POST',
      path: '/api/v1/trips/trip-1/transactions',
      payload: { type: 'expense', currency: 'THB', original_amount: 100, exchange_rate: 1 },
      entity: 'trips',
      tempId: engine.nextTempId(),
    });

    const res = await engine.syncQueue(async () => ({
      status: 403,
      error: 'not a trip member',
    }));

    expect(res).toEqual({ synced: 0, dropped: 1, remaining: 0 });
    expect(engine.getState().toastMessage).toContain('create_trip_transaction');
    expect(engine.getState().toastMessage).toContain('not a trip member');
  });

  it('enqueues invite accept/decline offline with optimistic cache update and reflects trip ops in SyncStatusBar', async () => {
    // Seed cached trip list with a pending invite while online.
    const originalFetch = global.fetch;
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify([
          {
            id: 'trip-1',
            owner_user_id: 'u1',
            name: 'Chiang Mai',
            start_date: '2026-08-01',
            end_date: null,
            base_currency: 'THB',
            budget_amount: 20000,
            is_active: true,
            member_count: 1,
            txn_count: 0,
            spent_base: 0,
            members: [
              {
                id: 'm2',
                trip_id: 'trip-1',
                user_id: 'u2',
                role: 'member',
                status: 'pending',
                invited_by_user_id: 'u1',
                invited_email: 'u2@test.com',
                joined_at: null,
              },
            ],
          },
        ]),
    })) as unknown as typeof fetch;

    await tripService.listTrips();

    // Go offline and accept invite + create another trip.
    setApiNetworkOnline(false);
    let latestState = { pendingCount: 0, failedCount: 0, syncing: false, lastSyncedAt: null, toastMessage: null };
    const unsub = subscribeOfflineQueue((st) => {
      latestState = st;
    });

    const accepted = await tripService.acceptInvite('trip-1', 'm2');
    expect(accepted.status).toBe('accepted');

    const declined = await tripService.declineInvite('trip-1', 'm3');
    expect(declined.status).toBe('declined');

    // Optimistic cached read reflects accepted member status immediately.
    const cachedTrips = (await tripService.listTrips()) as any[];
    expect(cachedTrips[0].members[0].status).toBe('accepted');
    expect(latestState.pendingCount).toBe(2);

    // SyncStatusBar renders the pending count for trip ops.
    const container = document.createElement('div');
    const root = createRoot(container);
    act(() => {
      root.render(
        React.createElement(SyncStatusBar, {
          vm: {
            ...latestState,
            isOnline: false,
            retrySync: jest.fn(async () => {}),
            dismissToast: jest.fn(),
          },
          theme: LIGHT_THEME,
          t: getTranslations('en'),
        })
      );
    });
    expect(container.textContent).toContain('2');
    expect(container.textContent).toContain(getTranslations('en').syncPending);

    act(() => root.unmount());
    unsub();
    global.fetch = originalFetch;
  });

  it('blocks offline edits to trip-mirrored personal transactions without enqueueing', async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          start_date: '2026-04-01',
          end_date: '2026-04-30',
          items: [
            {
              id: 'personal-tx-1',
              type: 'expense',
              amount: 230,
              currency: 'JPY',
              original_amount: 1000,
              exchange_rate: 0.23,
              base_amount: 230,
              category: 'Food',
              note: 'Ramen',
              date: '2026-04-02',
              trip_transaction_id: 'tt-1',
            },
          ],
          totals: { income: 0, expense: 230, balance: -230 },
        }),
    })) as unknown as typeof fetch;

    await transactionService.listByMonth('2026-04', 1);

    setApiNetworkOnline(false);
    let pending = 0;
    const unsub = subscribeOfflineQueue((st) => {
      pending = st.pendingCount;
    });

    await expect(
      transactionService.update('personal-tx-1', {
        type: 'expense',
        amount: 300,
        currency: 'JPY',
        original_amount: 1200,
        exchange_rate: 0.25,
        base_amount: 300,
        category: 'Food',
        date: '2026-04-02',
        note: 'Edited offline',
      })
    ).rejects.toThrow(/Trip-mirrored/i);

    expect(pending).toBe(0);
    // Reconnect & sync should have 0 ops.
    setApiNetworkOnline(true);
    const syncRes = await syncOfflineQueue(false);
    expect(syncRes).toEqual({ synced: 0, dropped: 0, remaining: 0 });

    unsub();
    global.fetch = originalFetch;
  });

  it('drops queued owner-only update_trip on 403 after ownership transfer, shows toast, reverts optimistic state, and refreshes trip detail', async () => {
    const originalFetch = global.fetch;
    const { useTripDetail } = require('../../hooks/useTripDetail');
    let detailVM: any;

    function Harness({ tripId }: { tripId: string }) {
      detailVM = useTripDetail(tripId, true);
      return null;
    }

    // 1. Online initial load as owner u1
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/v1/trips/trip-owned')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              id: 'trip-owned',
              owner_user_id: 'u1',
              name: 'Tokyo Original',
              start_date: '2026-12-01',
              end_date: '2026-12-10',
              base_currency: 'THB',
              is_active: true,
              members: [],
              totals: { spent_base: 0, income_base: 0, net_base: 0, txn_count: 0 },
              member_count: 1,
            }),
        } as Response;
      }
      return { ok: true, status: 200, text: async () => '[]' } as Response;
    }) as unknown as typeof fetch;

    const container = document.createElement('div');
    const root = createRoot(container);
    await act(async () => {
      root.render(React.createElement(Harness, { tripId: 'trip-owned' }));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(detailVM.detail?.name).toBe('Tokyo Original');

    // 2. Go offline & enqueue owner-only update_trip
    setApiNetworkOnline(false);
    await act(async () => {
      await detailVM.updateTrip({
        name: 'Tokyo Optimistic Rename',
        start_date: '2026-12-01',
        end_date: '2026-12-10',
        base_currency: 'THB',
      });
    });
    expect(detailVM.detail?.name).toBe('Tokyo Optimistic Rename');

    // 3. Ownership transferred on server -> PUT returns 403, GET returns u2 owner + original name
    let toastMsg: string | null = null;
    const unsub = subscribeOfflineQueue((st) => {
      toastMsg = st.toastMessage;
    });
    setApiNetworkOnline(true);
    global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/trips/trip-owned') && init?.method === 'PUT') {
        return {
          ok: false,
          status: 403,
          text: async () => JSON.stringify({ error: 'only owner can update trip' }),
        } as Response;
      }
      if (url.endsWith('/api/v1/trips/trip-owned')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              id: 'trip-owned',
              owner_user_id: 'u2',
              name: 'Tokyo Original',
              start_date: '2026-12-01',
              end_date: '2026-12-10',
              base_currency: 'THB',
              is_active: true,
              members: [],
              totals: { spent_base: 0, income_base: 0, net_base: 0, txn_count: 0 },
              member_count: 1,
            }),
        } as Response;
      }
      return { ok: true, status: 200, text: async () => '[]' } as Response;
    }) as unknown as typeof fetch;

    let syncRes!: { synced: number; dropped: number; remaining: number };
    await act(async () => {
      syncRes = await syncOfflineQueue(false);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(syncRes).toEqual({ synced: 0, dropped: 1, remaining: 0 });
    expect(toastMsg).toContain('only owner can update trip');

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    // Cached read reverted & mounted useTripDetail refreshed from server
    const cachedAfter = await tripService.getTrip('trip-owned');
    expect(cachedAfter.name).toBe('Tokyo Original');
    expect(detailVM.detail?.name).toBe('Tokyo Original');
    expect(detailVM.detail?.owner_user_id).toBe('u2');

    act(() => root.unmount());
    unsub();
    global.fetch = originalFetch;
  });
});
