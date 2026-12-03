import { act } from 'react';
import { useSearch } from '../useSearch';
import { transactionService } from '../../services/transactionService';
import { flushMicrotasks, renderHook } from '../../test/renderHook';
import type { TransactionDTO } from '../../types/transaction';

jest.mock('../../services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: { auth: { getSession: jest.fn(async () => ({ data: { session: null } })) } },
}));

const sampleTx = (id: string, note: string): TransactionDTO => ({
  id,
  user_id: 'u1',
  type: 'expense',
  amount: 50,
  base_amount: 50,
  category: 'Food',
  date: '2026-05-10',
  note,
});

describe('useSearch', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.restoreAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('debounces rapid query typing by 300ms and supports pagination via loadMore', async () => {
    const searchSpy = jest
      .spyOn(transactionService, 'search')
      .mockResolvedValueOnce({ items: [sampleTx('t1', 'initial')], total_count: 1, limit: 50, offset: 0 })
      .mockResolvedValueOnce({ items: [sampleTx('t2', 'ราเมง 1')], total_count: 2, limit: 50, offset: 0 })
      .mockResolvedValueOnce({ items: [sampleTx('t3', 'ราเมง 2')], total_count: 2, limit: 50, offset: 1 });

    const { result, unmount } = renderHook(() => useSearch(true));
    await flushMicrotasks();
    expect(searchSpy).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.setQuery('รา');
    });
    act(() => {
      jest.advanceTimersByTime(150);
    });
    act(() => {
      result.current.setQuery('ราเมง');
    });
    act(() => {
      jest.advanceTimersByTime(299);
    });
    // Still debounced: no second request yet
    expect(searchSpy).toHaveBeenCalledTimes(1);

    act(() => {
      jest.advanceTimersByTime(1);
    });
    await flushMicrotasks();
    expect(searchSpy).toHaveBeenCalledTimes(2);
    expect(searchSpy).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'ราเมง', offset: 0 }));
    expect(result.current.hasMore).toBe(true);

    // Pagination appends next page
    await act(async () => {
      await result.current.loadMore();
    });
    expect(searchSpy).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'ราเมง', offset: 1 }));
    expect(result.current.items.map((i) => i.id)).toEqual(['t2', 't3']);
    expect(result.current.hasMore).toBe(false);

    act(() => {
      result.current.clearFilters();
    });
    expect(result.current.query).toBe('');
    unmount();
  });
});
