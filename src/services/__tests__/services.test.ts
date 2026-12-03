import {
  apiRequest,
  clearOfflineData,
  setApiNetworkOnline,
  syncOfflineQueue,
} from '../apiClient';
import { budgetService } from '../budgetService';
import { categoryService } from '../categoryService';
import { fetchExchangeRate } from '../fxService';
import { recurringService } from '../recurringService';
import { reportService } from '../reportService';
import { settingsService } from '../settingsService';
import { transactionService } from '../transactionService';
import { transactionsToCSV, transactionsToJSON } from '../../utils/exportData';

jest.mock('../supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn(async () => ({ data: { session: { access_token: 'jwt-123' } } })),
    },
  },
}));

describe('services & apiClient', () => {
  const originalFetch = global.fetch;

  beforeEach(async () => {
    setApiNetworkOnline(true);
    await clearOfflineData();
    jest.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('routes all REST service calls cleanly and caches GET reads for offline fallback', async () => {
    const urls: string[] = [];
    global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      urls.push(`${init?.method ?? 'GET'} ${url}`);
      if (init?.method === 'DELETE') {
        return { ok: true, status: 204, text: async () => '' } as Response;
      }
      if (url.includes('/api/v1/recurring?')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ items: [{ id: 'r1' }], pending_recurring_count: 2 }),
        } as Response;
      }
      if (url.includes('/api/v1/recurring/preview')) {
        return { ok: true, status: 200, text: async () => JSON.stringify([]) } as Response;
      }
      if (url.includes('/api/v1/recurring/pending')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ pending_recurring_count: 1, items: [] }),
        } as Response;
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ id: 'ok-1', items: [], totals: { income: 0, expense: 0, balance: 0 } }),
      } as Response;
    }) as typeof fetch;

    await transactionService.listByMonth('2026-05', 1);
    await transactionService.search({ q: 'ramen', min_amount: 10, max_amount: 100, limit: 25, offset: 0 });
    await transactionService.getById('tx-1');
    await transactionService.create({
      type: 'expense',
      amount: 68.5,
      currency: 'JPY',
      original_amount: 10000,
      exchange_rate: 0.00685,
      base_amount: 68.5,
      category: 'Food',
      date: '2026-05-05',
      note: 'Ramen',
    });
    await transactionService.update('tx-1', {
      type: 'expense',
      amount: 70,
      category: 'Food',
      date: '2026-05-05',
      note: 'Ramen XL',
    });
    await transactionService.remove('tx-1');

    await categoryService.list();
    await categoryService.create({ name: 'Food', type: 'expense', icon: 'utensils', color: '#EA580C' });
    await categoryService.update('c1', { name: 'Dining', type: 'expense', icon: 'utensils', color: '#DC2626' });
    await categoryService.remove('c1');

    await budgetService.list('2026-05', 1);
    await budgetService.create({ amount: 500, period: 'monthly', category_id: 'c1' });
    await budgetService.update('b1', { amount: 600, period: 'monthly', category_id: 'c1' });
    await budgetService.remove('b1');

    const recList = await recurringService.list(420);
    expect(recList.pending_recurring_count).toBe(2);
    await recurringService.preview(30, 420);
    await recurringService.listPending(420);
    await recurringService.skip('r1', '2026-05-01');
    await recurringService.snooze('r1', '2026-05-01', 3);
    await recurringService.confirm('r1', '2026-05-01');
    await recurringService.create({
      type: 'expense',
      amount: 50,
      category_id: 'c1',
      note: 'Gym',
      frequency: 'monthly',
      interval_count: 1,
      start_date: '2026-05-01',
    });
    await recurringService.update('r1', {
      type: 'expense',
      amount: 55,
      category_id: 'c1',
      note: 'Gym',
      frequency: 'monthly',
      interval_count: 1,
      start_date: '2026-05-01',
    });
    await recurringService.createSalaryPreset({ amount: 50000, day_of_month: 25, language: 'th' });
    await recurringService.remove('r1');

    await reportService.daily('2026-05-05');
    await reportService.monthly('2026-05', 1);
    await reportService.yearly(2026);
    await reportService.comparison('month', '2026-05', 1, 'prev');

    expect(urls.some((u) => u.includes('/api/v1/reports/comparison'))).toBe(true);
    expect(urls.some((u) => u.includes('/api/v1/recurring/preview'))).toBe(true);
    expect(urls.some((u) => u.includes('/api/v1/recurring/r1/skip'))).toBe(true);

    // Offline read serves cached monthly transactions without hitting fetch.
    setApiNetworkOnline(false);
    const cached = await transactionService.listByMonth('2026-05', 1);
    expect(cached.items).toEqual([]);

    // Offline write enqueues and drains when back online.
    await recurringService.skip('r1', '2026-05-10');
    setApiNetworkOnline(true);
    const synced = await syncOfflineQueue(false);
    expect(synced.synced).toBe(1);
  });

  it('guards against HTML error pages and surfaces JSON API errors', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 502,
      text: async () => '<!doctype html><html><body>Bad Gateway</body></html>',
    })) as typeof fetch;

    await expect(apiRequest('/api/v1/categories')).rejects.toThrow(/received HTML instead of JSON/i);
  });

  it('fetchExchangeRate fetches rate, caches per pair/day, and returns 1 for same currency', async () => {
    expect((await fetchExchangeRate('USD', 'USD')).rate).toBe(1);
    global.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({ rates: { USD: 0.00685 } }),
    })) as typeof fetch;

    const r1 = await fetchExchangeRate('JPY', 'USD');
    const r2 = await fetchExchangeRate('JPY', 'USD');
    expect(r1).toEqual({ rate: 0.00685, source: 'open.er-api.com' });
    expect(r2).toEqual({ rate: 0.00685, source: 'cache' });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('settingsService persists preferences and exports multi-currency CSV/JSON fields', async () => {
    await settingsService.save({
      currency: 'THB',
      firstDayOfMonth: 25,
      theme: 'dark',
      language: 'th',
    });
    const loaded = await settingsService.load();
    expect(loaded).toEqual({
      currency: 'THB',
      firstDayOfMonth: 25,
      theme: 'dark',
      language: 'th',
    });

    const sample = [
      {
        id: 't1',
        user_id: 'u1',
        type: 'expense' as const,
        amount: 68.5,
        currency: 'JPY',
        original_amount: 10000,
        exchange_rate: 0.00685,
        base_amount: 68.5,
        category: 'Food',
        date: '2026-05-05',
        note: 'Ramen',
      },
    ];
    const csv = transactionsToCSV(sample);
    expect(csv).toContain('currency,original_amount,exchange_rate,base_amount');
    expect(csv).toContain('JPY,10000,0.00685,68.5');
    const parsed = JSON.parse(transactionsToJSON(sample));
    expect(parsed[0].base_amount).toBe(68.5);
    expect(parsed[0].currency).toBe('JPY');
  });
});
