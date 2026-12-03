import { act } from 'react';
import { useBudgets } from '../useBudgets';
import { useCategoriesViewModel } from '../useCategoriesViewModel';
import { useFxRate } from '../useFxRate';
import { useRecurring } from '../useRecurring';
import { useReportsViewModel } from '../useReportsViewModel';
import { useSettingsViewModel } from '../useSettingsViewModel';
import { useTransactionsViewModel } from '../useTransactionsViewModel';
import { budgetService } from '../../services/budgetService';
import { categoryService } from '../../services/categoryService';
import * as fxService from '../../services/fxService';
import { recurringService } from '../../services/recurringService';
import { reportService } from '../../services/reportService';
import { settingsService } from '../../services/settingsService';
import { transactionService } from '../../services/transactionService';
import { flushMicrotasks, renderHook } from '../../test/renderHook';

jest.mock('../../services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn(async () => ({ data: { session: null } })),
      onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
    },
  },
}));

describe('core ViewModel hooks', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('useTransactionsViewModel loads monthly ledger, filters, mutates, and exposes pendingRecurringCount', async () => {
    jest.spyOn(transactionService, 'listByMonth').mockResolvedValue({
      start_date: '2026-05-01',
      end_date: '2026-05-31',
      items: [
        { id: '1', user_id: 'u1', type: 'income', amount: 1000, base_amount: 1000, category: 'Salary', date: '2026-05-01', note: 'Pay' },
        { id: '2', user_id: 'u1', type: 'expense', amount: 50, base_amount: 50, category: 'Food', date: '2026-05-02', note: 'Lunch' },
      ],
      totals: { income: 1000, expense: 50, balance: 950 },
      pending_recurring_count: 5,
    });
    jest.spyOn(transactionService, 'create').mockResolvedValue({} as never);
    jest.spyOn(transactionService, 'update').mockResolvedValue({} as never);
    jest.spyOn(transactionService, 'remove').mockResolvedValue(undefined);
    jest.spyOn(settingsService, 'exportTextFile').mockResolvedValue(undefined);

    const { result, unmount } = renderHook(() => useTransactionsViewModel(true, 1));
    await flushMicrotasks();

    expect(result.current.pendingRecurringCount).toBe(5);
    expect(result.current.incomeCount).toBe(1);
    expect(result.current.expenseCount).toBe(1);

    act(() => {
      result.current.setTypeFilter('expense');
      result.current.setSearchQuery('lunch');
    });
    expect(result.current.filteredItems).toHaveLength(1);

    act(() => {
      result.current.clearFilters();
      result.current.prevMonth();
      result.current.nextMonth();
    });

    await act(async () => {
      expect(
        await result.current.addTransaction({
          type: 'expense',
          amount: 10,
          category: 'Food',
          date: '2026-05-02',
          note: 'Tea',
        })
      ).toBe(true);
      expect(
        await result.current.editTransaction('2', {
          type: 'expense',
          amount: 12,
          category: 'Food',
          date: '2026-05-02',
          note: 'Tea',
        })
      ).toBe(true);
      await result.current.deleteTransaction('2');
      await result.current.exportCSV();
      await result.current.exportJSON();
    });
    unmount();
  });

  it('useCategoriesViewModel, useBudgets, useRecurring, useReportsViewModel, useSettingsViewModel, useFxRate', async () => {
    jest.spyOn(categoryService, 'list').mockResolvedValue([
      { id: 'c1', user_id: 'u1', name: 'Food', type: 'expense', icon: 'utensils', color: '#EA580C' },
    ]);
    jest.spyOn(categoryService, 'create').mockResolvedValue({} as never);
    jest.spyOn(categoryService, 'update').mockResolvedValue({} as never);
    jest.spyOn(categoryService, 'remove').mockResolvedValue(undefined);

    const cat = renderHook(() => useCategoriesViewModel(true));
    await flushMicrotasks();
    expect(cat.result.current.categories).toHaveLength(1);
    await act(async () => {
      await cat.result.current.addCategory({ name: 'Rent', type: 'expense', icon: 'home', color: '#2563EB' });
      await cat.result.current.editCategory('c1', { name: 'Dining', type: 'expense', icon: 'utensils', color: '#DC2626' });
      await cat.result.current.deleteCategory('c1');
    });
    cat.unmount();

    jest.spyOn(budgetService, 'list').mockResolvedValue({
      month: '2026-05',
      start_date: '2026-05-01',
      end_date: '2026-05-31',
      items: [],
    });
    jest.spyOn(budgetService, 'create').mockResolvedValue({} as never);
    jest.spyOn(budgetService, 'update').mockResolvedValue({} as never);
    jest.spyOn(budgetService, 'remove').mockResolvedValue(undefined);

    const bud = renderHook(() => useBudgets(true, 1));
    await flushMicrotasks();
    act(() => {
      bud.result.current.prevMonth();
      bud.result.current.nextMonth();
    });
    await act(async () => {
      await bud.result.current.addBudget({ amount: 500, period: 'monthly' });
      await bud.result.current.editBudget('b1', { amount: 600, period: 'monthly' });
      await bud.result.current.deleteBudget('b1');
    });
    bud.unmount();

    jest.spyOn(recurringService, 'list').mockResolvedValue({ items: [], pending_recurring_count: 3 });
    jest.spyOn(recurringService, 'create').mockResolvedValue({} as never);
    jest.spyOn(recurringService, 'update').mockResolvedValue({} as never);
    jest.spyOn(recurringService, 'remove').mockResolvedValue(undefined);
    jest.spyOn(recurringService, 'createSalaryPreset').mockResolvedValue({ rule: {} as never, created: true });

    const rec = renderHook(() => useRecurring(true));
    await flushMicrotasks();
    expect(rec.result.current.pendingRecurringCount).toBe(3);
    await act(async () => {
      await rec.result.current.addRule({
        type: 'expense',
        amount: 50,
        category_id: 'c1',
        note: 'Gym',
        frequency: 'monthly',
        interval_count: 1,
        start_date: '2026-05-01',
      });
      await rec.result.current.editRule('r1', {
        type: 'expense',
        amount: 60,
        category_id: 'c1',
        note: 'Gym',
        frequency: 'monthly',
        interval_count: 1,
        start_date: '2026-05-01',
      });
      await rec.result.current.createSalaryPreset({ amount: 50000, day_of_month: 25 });
      await rec.result.current.deleteRule('r1');
    });
    rec.unmount();

    jest.spyOn(reportService, 'daily').mockResolvedValue({
      date: '2026-05-05',
      income: 0,
      expense: 50,
      balance: -50,
      by_category: [],
      items: [],
    });
    jest.spyOn(reportService, 'monthly').mockResolvedValue({
      month: '2026-05',
      start_date: '2026-05-01',
      end_date: '2026-05-31',
      income: 1000,
      expense: 200,
      balance: 800,
      by_category: [],
    });
    jest.spyOn(reportService, 'yearly').mockResolvedValue({
      year: 2026,
      income: 12000,
      expense: 4000,
      balance: 8000,
      months: [],
    });

    const rep = renderHook(() => useReportsViewModel(true, 1));
    await flushMicrotasks();
    act(() => {
      rep.result.current.setMode('daily');
      rep.result.current.prevPeriod();
      rep.result.current.nextPeriod();
    });
    await flushMicrotasks();
    act(() => {
      rep.result.current.setMode('yearly');
      rep.result.current.prevPeriod();
      rep.result.current.nextPeriod();
    });
    await flushMicrotasks();
    rep.unmount();

    jest.spyOn(settingsService, 'load').mockResolvedValue({
      currency: 'USD',
      firstDayOfMonth: 1,
      theme: 'light',
      language: 'en',
    });
    jest.spyOn(settingsService, 'save').mockResolvedValue(undefined);
    const set = renderHook(() => useSettingsViewModel());
    await flushMicrotasks();
    await act(async () => {
      await set.result.current.updateCurrency('THB');
      await set.result.current.updateFirstDayOfMonth(25);
      await set.result.current.updateTheme('dark');
      await set.result.current.updateLanguage('th');
    });
    expect(set.result.current.settings.currency).toBe('THB');
    set.unmount();

    jest.spyOn(fxService, 'fetchExchangeRate').mockResolvedValue({ rate: 0.00685, source: 'open.er-api.com' });
    const fx = renderHook(() => useFxRate());
    let rate: number | null = null;
    await act(async () => {
      rate = await fx.result.current.lookup('JPY', 'USD');
    });
    expect(rate).toBe(0.00685);
    fx.unmount();
  });
});
