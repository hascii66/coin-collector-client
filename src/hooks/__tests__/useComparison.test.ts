import { act } from 'react';
import {
  buildComparisonCacheKey,
  clearComparisonCache,
  useComparison,
} from '../useComparison';
import { reportService } from '../../services/reportService';
import { flushMicrotasks, renderHook } from '../../test/renderHook';
import type { ComparisonMode, ComparisonReportDTO } from '../../types/report';

jest.mock('../../services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: { auth: { getSession: jest.fn(async () => ({ data: { session: null } })) } },
}));

const makeComparison = (period: string, compare: 'prev' | 'yoy'): ComparisonReportDTO => ({
  mode: 'month',
  compare,
  period,
  comparison_period: compare === 'yoy' ? '2025-05' : '2026-04',
  start_date: '2026-05-01',
  end_date: '2026-05-31',
  comparison_start_date: '2026-04-01',
  comparison_end_date: '2026-04-30',
  current: { income: 5000, expense: 2000, net: 3000 },
  previous: { income: 4000, expense: 2500, net: 1500 },
  delta: { income: 1000, expense: -500, net: 1500 },
  delta_pct: { income: 25, expense: -20, net: 100 },
  categories: [],
});

describe('useComparison', () => {
  beforeEach(() => {
    clearComparisonCache();
    jest.restoreAllMocks();
  });

  it('caches by (mode, period, firstDay, compare) and reuses cached entries on toggle back', async () => {
    expect(buildComparisonCacheKey('month', '2026-05', 25, 'prev')).toBe('month:2026-05:25:prev');
    expect(buildComparisonCacheKey('month', '2026-05', 25, 'yoy')).toBe('month:2026-05:25:yoy');

    const compSpy = jest
      .spyOn(reportService, 'comparison')
      .mockImplementation(async (_mode, period, _firstDay, compare) => makeComparison(period, compare));

    const { result, rerender, unmount } = renderHook(
      ({ mode, period, firstDay }: { mode: ComparisonMode; period: string; firstDay: number }) =>
        useComparison(true, mode, period, firstDay),
      { mode: 'month', period: '2026-05', firstDay: 25 }
    );

    await flushMicrotasks();
    expect(compSpy).toHaveBeenCalledTimes(1);
    expect(compSpy).toHaveBeenLastCalledWith('month', '2026-05', 25, 'prev');
    expect(result.current.data?.comparison_period).toBe('2026-04');

    // Toggle to YoY -> fetches new key
    act(() => {
      result.current.setCompare('yoy');
    });
    await flushMicrotasks();
    expect(compSpy).toHaveBeenCalledTimes(2);
    expect(compSpy).toHaveBeenLastCalledWith('month', '2026-05', 25, 'yoy');

    // Toggle back to MoM -> served from cache (no 3rd call!)
    act(() => {
      result.current.setCompare('prev');
    });
    await flushMicrotasks();
    expect(compSpy).toHaveBeenCalledTimes(2);

    // Changing firstDay invalidates cache key -> fetches
    rerender({ mode: 'month', period: '2026-05', firstDay: 1 });
    await flushMicrotasks();
    expect(compSpy).toHaveBeenCalledTimes(3);

    // Yearly mode enforces compare='yoy'
    rerender({ mode: 'year', period: '2026', firstDay: 1 });
    await flushMicrotasks();
    expect(compSpy).toHaveBeenLastCalledWith('year', '2026', 1, 'yoy');

    unmount();
  });
});
