import { act } from 'react';
import { useRecurringPending } from '../useRecurringPending';
import {
  buildRecurringPreviewCacheKey,
  clearRecurringPreviewCache,
  useRecurringPreview,
} from '../useRecurringPreview';
import {
  clearOfflineData,
  setApiNetworkOnline,
  subscribeOfflineQueue,
} from '../../services/apiClient';
import { recurringService } from '../../services/recurringService';
import { detectQueueOp } from '../../utils/offlineQueueEngine';
import { flushMicrotasks, renderHook } from '../../test/renderHook';
import type { PendingRecurringItemDTO } from '../../types/recurring';

jest.mock('../../services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn(async () => ({ data: { session: { access_token: 'tok-test' } } })),
    },
  },
}));

describe('useRecurringPending & useRecurringPreview', () => {
  beforeEach(async () => {
    setApiNetworkOnline(true);
    await clearOfflineData();
    clearRecurringPreviewCache();
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    setApiNetworkOnline(true);
    await clearOfflineData();
  });

  it('enqueues confirm_recurring, skip_recurring, and snooze_recurring ops when offline', async () => {
    expect(detectQueueOp('POST', '/api/v1/recurring/r1/skip', 'recurring')).toBe('skip_recurring');
    expect(detectQueueOp('POST', '/api/v1/recurring/r1/snooze', 'recurring')).toBe('snooze_recurring');
    expect(detectQueueOp('POST', '/api/v1/recurring/r1/confirm', 'recurring')).toBe('confirm_recurring');

    const pendingItems: PendingRecurringItemDTO[] = [
      {
        rule_id: 'r1',
        occurrence_date: '2026-05-01',
        effective_date: '2026-05-01',
        type: 'expense',
        amount: 100,
        currency: '',
        base_amount: 100,
        category_id: 'c1',
        note: 'Rent',
        snoozed: false,
      },
      {
        rule_id: 'r1',
        occurrence_date: '2026-05-02',
        effective_date: '2026-05-02',
        type: 'expense',
        amount: 100,
        currency: '',
        base_amount: 100,
        category_id: 'c1',
        note: 'Rent',
        snoozed: false,
      },
      {
        rule_id: 'r1',
        occurrence_date: '2026-05-03',
        effective_date: '2026-05-03',
        type: 'expense',
        amount: 100,
        currency: '',
        base_amount: 100,
        category_id: 'c1',
        note: 'Rent',
        snoozed: false,
      },
    ];

    jest.spyOn(recurringService, 'listPending').mockResolvedValue({
      pending_recurring_count: 3,
      items: pendingItems,
    });

    const onMutated = jest.fn();
    let queuedCount = 0;
    const unsub = subscribeOfflineQueue((st) => {
      queuedCount = st.pendingCount;
    });

    const { result, unmount } = renderHook(() => useRecurringPending(true, 3, onMutated));
    act(() => {
      result.current.openSheet();
    });
    await flushMicrotasks();
    expect(result.current.items).toHaveLength(3);

    // Switch offline -> confirm, skip, and snooze must enqueue into cc_offline_queue without throwing.
    setApiNetworkOnline(false);

    await act(async () => {
      expect(await result.current.confirmOne(pendingItems[0])).toBe(true);
      expect(await result.current.skipOne(pendingItems[1])).toBe(true);
      expect(await result.current.snoozeOne(pendingItems[2], 5)).toBe(true);
    });

    expect(queuedCount).toBe(3);
    expect(result.current.items).toHaveLength(0);
    expect(result.current.pendingCount).toBe(0);
    expect(onMutated).toHaveBeenCalledTimes(3);

    unsub();
    unmount();
  });

  it('supports bulk confirmAll and skipAll', async () => {
    const items: PendingRecurringItemDTO[] = [
      {
        rule_id: 'r2',
        occurrence_date: '2026-05-01',
        effective_date: '2026-05-01',
        type: 'expense',
        amount: 20,
        currency: '',
        base_amount: 20,
        category_id: 'c1',
        note: 'Sub',
        snoozed: false,
      },
      {
        rule_id: 'r2',
        occurrence_date: '2026-05-02',
        effective_date: '2026-05-02',
        type: 'expense',
        amount: 20,
        currency: '',
        base_amount: 20,
        category_id: 'c1',
        note: 'Sub',
        snoozed: false,
      },
    ];
    jest.spyOn(recurringService, 'listPending').mockResolvedValue({
      pending_recurring_count: 2,
      items,
    });
    const confirmSpy = jest.spyOn(recurringService, 'confirm').mockResolvedValue({} as never);
    const skipSpy = jest.spyOn(recurringService, 'skip').mockResolvedValue({} as never);

    const { result, unmount } = renderHook(() => useRecurringPending(true, 2));
    act(() => result.current.openSheet());
    await flushMicrotasks();

    await act(async () => {
      await result.current.confirmAll();
    });
    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(result.current.items).toHaveLength(0);

    await act(async () => {
      await result.current.refresh();
    });
    await act(async () => {
      await result.current.skipAll();
    });
    expect(skipSpy).toHaveBeenCalledTimes(2);
    unmount();
  });

  it('useRecurringPreview caches by (tzOffset, days) and groups by rule_id', async () => {
    expect(buildRecurringPreviewCacheKey(420, 30)).toBe('420:30');
    const previewSpy = jest.spyOn(recurringService, 'preview').mockResolvedValue([
      {
        rule_id: 'r1',
        projected_date: '2026-05-10',
        type: 'expense',
        amount: 50,
        currency: '',
        base_amount: 50,
        category_id: 'c1',
        note: 'Plan',
      },
    ]);

    const first = renderHook(({ days }) => useRecurringPreview(true, days, 420), { days: 30 });
    await flushMicrotasks();
    expect(previewSpy).toHaveBeenCalledTimes(1);
    expect(first.result.current.byRuleId.get('r1')).toHaveLength(1);

    // Same (tzOffset=420, days=30) hits cache -> no second call.
    const second = renderHook(() => useRecurringPreview(true, 30, 420));
    await flushMicrotasks();
    expect(previewSpy).toHaveBeenCalledTimes(1);

    // Different days (7) triggers new request.
    first.rerender({ days: 7 });
    await flushMicrotasks();
    expect(previewSpy).toHaveBeenCalledTimes(2);

    first.unmount();
    second.unmount();
  });
});
