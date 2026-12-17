import test from 'node:test';
import assert from 'node:assert/strict';

import { mapTransactionToUpsertDTO, mapCategoryToUpsertDTO, normalizeApiBaseUrl } from '../mappers.ts';
import {
  shiftMonthKey,
  shiftDateISO,
  clampPastOrTodayISO,
  periodRange,
  isValidISODate,
  getYesterdayISO,
  isFutureISODate,
} from '../dateRange.ts';
import {
  categoryTintPair,
  isValidHexColor,
  resolveCategoryColor,
} from '../categoryColors.ts';
import { transactionsToCSV, transactionsToJSON } from '../exportData.ts';
import { formatCurrency, formatTransactionAmount } from '../format.ts';
import { createLatestRequestGuard } from '../latestRequest.ts';
import {
  createMemoryStore,
  createOfflineQueueEngine,
  OFFLINE_QUEUE_KEY,
} from '../offlineQueueEngine.ts';
import { resolveTheme } from '../theme.ts';
import { getTranslations, formatMonthDisplay } from '../i18n.ts';
import { buildEmailRedirectTo, parseAuthCallbackFromUrl } from '../authCallback.ts';
import type { TransactionDTO } from '../../types/transaction.ts';

test('mapTransactionToUpsertDTO strips extra fields and trims strings', () => {
  const input = {
    id: 'should-strip',
    user_id: 'should-strip',
    created_at: '2026-02-01T00:00:00Z',
    type: 'expense' as const,
    amount: 42.5,
    category: '  Food  ',
    date: '2026-02-10',
    note: '  Lunch  ',
  };
  const dto = mapTransactionToUpsertDTO(input);
  assert.deepEqual(dto, {
    type: 'expense',
    amount: 42.5,
    original_amount: 42.5,
    exchange_rate: 1,
    base_amount: 42.5,
    category: 'Food',
    date: '2026-02-10',
    note: 'Lunch',
  });
  assert.equal('id' in dto, false);
  assert.equal('user_id' in dto, false);

  const fxDto = mapTransactionToUpsertDTO({
    type: 'expense',
    amount: 10000,
    currency: 'jpy',
    original_amount: 10000,
    exchange_rate: 0.00685,
    category: 'Ramen',
    date: '2026-02-10',
  });
  assert.equal(fxDto.currency, 'JPY');
  assert.equal(fxDto.original_amount, 10000);
  assert.equal(fxDto.exchange_rate, 0.00685);
  assert.equal(fxDto.base_amount, 68.5);
  assert.equal(fxDto.amount, 68.5);
});

test('mapCategoryToUpsertDTO strips extra fields', () => {
  const dto = mapCategoryToUpsertDTO({
    id: 'c1',
    user_id: 'u1',
    name: ' Coffee ',
    type: 'expense',
    icon: ' ☕ ',
    color: ' #d97706 ',
  });
  assert.deepEqual(dto, { name: 'Coffee', type: 'expense', icon: '☕', color: '#D97706' });
});

test('categoryColors prefers DB hex color and computes light/dark tint pairs', () => {
  assert.equal(isValidHexColor('#D97706'), true);
  assert.equal(isValidHexColor('blue'), false);
  assert.equal(resolveCategoryColor('#7c3aed', 'coffee', 'Food', 'expense'), '#7C3AED');
  assert.equal(resolveCategoryColor('', 'coffee', 'Food', 'expense'), '#D97706');
  assert.equal(resolveCategoryColor('', '', 'เงินเดือน', 'income'), '#157347');
  const lightTint = categoryTintPair('#D97706', 'light');
  const darkTint = categoryTintPair('#D97706', 'dark');
  assert.equal(lightTint.fg, '#D97706');
  assert.notEqual(lightTint.bg, darkTint.bg);
});

test('shiftMonthKey handles year rollovers cleanly', () => {
  assert.equal(shiftMonthKey('2026-01', -1), '2025-12');
  assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
  assert.equal(shiftMonthKey('2026-02', 1), '2026-03');
});

test('shiftDateISO handles month, year, and leap-year rollovers cleanly', () => {
  assert.equal(shiftDateISO('2024-03-01', -1), '2024-02-29');
  assert.equal(shiftDateISO('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftDateISO('2026-01-01', -1), '2025-12-31');
  assert.equal(shiftDateISO('2026-12-31', 1), '2027-01-01');
});

test('clampPastOrTodayISO rejects invalid or future dates and keeps fallback', () => {
  assert.equal(clampPastOrTodayISO('2026-12-03', '2026-12-02', '2026-12-02'), '2026-12-02');
  assert.equal(clampPastOrTodayISO('2026-02-30', '2026-12-02', '2026-12-02'), '2026-12-02');
  assert.equal(clampPastOrTodayISO('2026-12-02', '2026-12-01', '2026-12-02'), '2026-12-02');
  assert.equal(clampPastOrTodayISO('2026-11-15', '2026-12-02', '2026-12-02'), '2026-11-15');
});

test('periodRange handles leap years and custom firstDayOfMonth', () => {
  assert.deepEqual(periodRange('2026-02', 1), { start: '2026-02-01', end: '2026-02-28' });
  assert.deepEqual(periodRange('2024-02', 1), { start: '2024-02-01', end: '2024-02-29' });
  assert.deepEqual(periodRange('2026-02', 15), { start: '2026-02-15', end: '2026-03-14' });
  assert.deepEqual(periodRange('2026-12', 28), { start: '2026-12-28', end: '2027-01-27' });
});

test('isValidISODate rejects impossible calendar dates like 2026-02-30', () => {
  assert.equal(isValidISODate('2026-02-28'), true);
  assert.equal(isValidISODate('2024-02-29'), true);
  assert.equal(isValidISODate('2026-02-29'), false);
  assert.equal(isValidISODate('2026-02-30'), false);
  assert.equal(isValidISODate('2026-13-01'), false);
  assert.equal(isValidISODate('bad-date'), false);
});

test('isFutureISODate rejects dates after today while allowing today and past', () => {
  assert.equal(isFutureISODate('2026-12-03', '2026-12-02'), true);
  assert.equal(isFutureISODate('2026-12-02', '2026-12-02'), false);
  assert.equal(isFutureISODate('2026-12-01', '2026-12-02'), false);
});

test('transactionsToCSV escapes RFC-4180 punctuation and neutralizes spreadsheet formulas', () => {
  const rows: TransactionDTO[] = [
    {
      id: '1',
      user_id: 'u1',
      type: 'expense',
      amount: 12.5,
      category: 'Food, "Drinks"',
      date: '2026-02-10',
      note: '=SUM(A1:A2)\nline2',
    },
    {
      id: '2',
      user_id: 'u1',
      type: 'income',
      amount: 100,
      category: '+Bonus',
      date: '2026-02-11',
      note: 'normal note',
    },
  ];

  const csv = transactionsToCSV(rows);
  const lines = csv.split('\r\n');
  assert.equal(
    lines[0],
    'id,date,type,category,currency,original_amount,exchange_rate,base_amount,amount,note'
  );
  assert.ok(csv.includes('"Food, ""Drinks"""'));
  assert.ok(csv.includes('"\'=SUM(A1:A2)\nline2"'));
  assert.ok(csv.includes("'+Bonus"));

  const parsed = JSON.parse(transactionsToJSON(rows));
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].original_amount, 12.5);
  assert.equal(parsed[0].exchange_rate, 1);
  assert.equal(parsed[0].base_amount, 12.5);
});

test('formatTransactionAmount displays original and converted for foreign currency', () => {
  const jpy = formatTransactionAmount(
    {
      type: 'expense',
      amount: 68.5,
      currency: 'JPY',
      original_amount: 10000,
      exchange_rate: 0.00685,
      base_amount: 68.5,
    },
    'USD',
    'en'
  );
  assert.ok(jpy.primary.includes('10,000'));
  assert.ok(jpy.secondary?.includes('68.50'));

  const base = formatTransactionAmount(
    {
      type: 'income',
      amount: 500,
      currency: 'USD',
      original_amount: 500,
      exchange_rate: 1,
      base_amount: 500,
    },
    'USD',
    'en'
  );
  assert.equal(base.secondary, undefined);
});

test('formatCurrency formats numbers with currency code', () => {
  const formatted = formatCurrency(1234.5, 'USD');
  assert.ok(formatted.includes('1,234.50'));
});

test('getYesterdayISO handles month rollover cleanly', () => {
  assert.equal(getYesterdayISO(new Date(2026, 2, 1)), '2026-02-28');
  assert.equal(getYesterdayISO(new Date(2024, 2, 1)), '2024-02-29');
});

test('resolveTheme resolves system, light, and dark warm palettes', () => {
  const light = resolveTheme('light', 'dark');
  const dark = resolveTheme('dark', 'light');
  const sysDark = resolveTheme('system', 'dark');
  const sysLight = resolveTheme('system', null);
  assert.equal(light.mode, 'light');
  assert.equal(dark.mode, 'dark');
  assert.equal(sysDark.mode, 'dark');
  assert.equal(sysLight.mode, 'light');
  assert.notEqual(light.ground, dark.ground);
  assert.notEqual(light.card, dark.card);
});

test('i18n has complete Thai and English dictionaries and month formatting', () => {
  const en = getTranslations('en');
  const th = getTranslations('th');
  const enKeys = Object.keys(en).sort();
  const thKeys = Object.keys(th).sort();
  assert.deepEqual(thKeys, enKeys);
  for (const key of enKeys) {
    assert.ok((en as Record<string, string>)[key].length > 0, `empty en.${key}`);
    assert.ok((th as Record<string, string>)[key].length > 0, `empty th.${key}`);
  }
  assert.ok(formatMonthDisplay('2026-12', 'en').includes('2026'));
  assert.ok(formatMonthDisplay('2026-12', 'th').length > 4);
  assert.ok(en.daily.length > 0 && th.daily.length > 0);
  assert.ok(en.dailyTransactionsTitle.length > 0 && th.dailyTransactionsTitle.length > 0);
  assert.ok(en.selectDate.length > 0 && th.selectDate.length > 0);
});

test('normalizeApiBaseUrl adds missing scheme and strips trailing slashes', () => {
  assert.equal(
    normalizeApiBaseUrl('coin-collector-backend.example.workers.dev/'),
    'https://coin-collector-backend.example.workers.dev'
  );
  assert.equal(
    normalizeApiBaseUrl('https://coin-collector-backend.example.workers.dev///'),
    'https://coin-collector-backend.example.workers.dev'
  );
  assert.equal(normalizeApiBaseUrl('localhost:8787/'), 'http://localhost:8787');
  assert.equal(normalizeApiBaseUrl(''), 'http://localhost:8787');
});

test('createLatestRequestGuard ignores stale out-of-order responses', async () => {
  const guard = createLatestRequestGuard();
  let applied: string | null = null;

  let resolveFirst!: (v: string) => void;
  let resolveSecond!: (v: string) => void;
  const firstPromise = new Promise<string>((r) => {
    resolveFirst = r;
  });
  const secondPromise = new Promise<string>((r) => {
    resolveSecond = r;
  });

  const firstId = guard.next();
  const secondId = guard.next();

  const runFirst = firstPromise.then((v) => {
    if (guard.isLatest(firstId)) applied = v;
  });
  const runSecond = secondPromise.then((v) => {
    if (guard.isLatest(secondId)) applied = v;
  });

  // Newer response arrives first, older slow response arrives second
  resolveSecond('2026-12-02');
  await runSecond;
  resolveFirst('2026-12-03');
  await runFirst;

  assert.equal(applied, '2026-12-02');
});

test('offlineQueue persists across restarts and reconciles temp negative IDs in cache and pending ops', async () => {
  const storage = createMemoryStore();
  const engine1 = createOfflineQueueEngine(storage, { sleep: async () => {} });
  await engine1.init();

  await engine1.saveReadCache('/api/v1/categories', []);
  await engine1.saveReadCache('/api/v1/transactions?month=2026-12&first_day=1', {
    start_date: '2026-12-01',
    end_date: '2026-12-31',
    items: [],
    totals: { income: 0, expense: 0, balance: 0 },
  });

  // Enqueue offline category create (-1), dependent budget create referencing -1,
  // offline transaction create (-2), and update targeting -2.
  const catTempId = engine1.nextTempId();
  assert.equal(catTempId, '-1');
  await engine1.enqueueWrite({
    op: 'POST categories',
    method: 'POST',
    path: '/api/v1/categories',
    payload: { name: 'Travel', type: 'expense', icon: 'navigation' },
    entity: 'categories',
    tempId: catTempId,
    optimisticRecord: { id: catTempId, name: 'Travel', type: 'expense', icon: 'navigation' },
  });

  const budTempId = engine1.nextTempId();
  await engine1.enqueueWrite({
    op: 'POST budgets',
    method: 'POST',
    path: '/api/v1/budgets',
    payload: { category_id: catTempId, amount: 500, period: 'monthly' },
    entity: 'budgets',
    tempId: budTempId,
  });

  const txTempId = engine1.nextTempId();
  await engine1.enqueueWrite({
    op: 'POST transactions',
    method: 'POST',
    path: '/api/v1/transactions',
    payload: { type: 'expense', amount: 100, base_amount: 100, category: 'Travel', date: '2026-12-03', note: '' },
    entity: 'transactions',
    tempId: txTempId,
    optimisticRecord: { id: txTempId, type: 'expense', amount: 100, base_amount: 100, category: 'Travel', date: '2026-12-03', note: '' },
  });

  await engine1.enqueueWrite({
    op: 'PUT transactions',
    method: 'PUT',
    path: `/api/v1/transactions/${txTempId}`,
    payload: { type: 'expense', amount: 150, base_amount: 150, category: 'Travel', date: '2026-12-03', note: 'Updated' },
    entity: 'transactions',
    optimisticRecord: { id: txTempId, amount: 150, base_amount: 150, note: 'Updated' },
  });

  // Verify persisted at exact key cc_offline_queue
  const persistedRaw = await storage.getItem(OFFLINE_QUEUE_KEY);
  assert.ok(persistedRaw);
  assert.equal(JSON.parse(persistedRaw).length, 4);

  // Simulate full app restart by constructing a brand new engine against the same storage
  const engine2 = createOfflineQueueEngine(storage, { sleep: async () => {} });
  await engine2.init();
  assert.equal(engine2.getQueue().length, 4);
  assert.equal(engine2.nextTempId(), '-4');

  const seenCalls: { method: string; path: string; payload: unknown }[] = [];
  const res = await engine2.syncQueue(async (item) => {
    seenCalls.push({ method: item.method, path: item.path, payload: item.payload });
    if (item.method === 'POST' && item.path === '/api/v1/categories') {
      return { status: 201, data: { id: 'uuid-cat-1', ...(item.payload as object) } };
    }
    if (item.method === 'POST' && item.path === '/api/v1/budgets') {
      return { status: 201, data: { id: 'uuid-bud-1', ...(item.payload as object) } };
    }
    if (item.method === 'POST' && item.path === '/api/v1/transactions') {
      return { status: 201, data: { id: 'uuid-tx-1', ...(item.payload as object) } };
    }
    if (item.method === 'PUT' && item.path === '/api/v1/transactions/uuid-tx-1') {
      return { status: 200, data: { id: 'uuid-tx-1', ...(item.payload as object) } };
    }
    return { status: 400, error: 'unexpected call' };
  });

  assert.deepEqual(res, { synced: 4, dropped: 0, remaining: 0 });
  assert.equal((seenCalls[1].payload as { category_id: string }).category_id, 'uuid-cat-1');
  assert.equal(seenCalls[3].path, '/api/v1/transactions/uuid-tx-1');

  // Verify read cache also reconciled temp IDs to server UUIDs
  const cachedCats = await engine2.getReadCache<{ id: string }[]>('/api/v1/categories');
  assert.equal(cachedCats?.[0].id, 'uuid-cat-1');
  const cachedTx = await engine2.getReadCache<{ items: { id: string; note: string }[] }>(
    '/api/v1/transactions?month=2026-12&first_day=1'
  );
  assert.equal(cachedTx?.items[0].id, 'uuid-tx-1');
  assert.equal(cachedTx?.items[0].note, 'Updated');
});

test('offlineQueue drops 4xx with toast and caps 5xx retries at 3 with exponential backoff', async () => {
  const storage = createMemoryStore();
  const delays: number[] = [];
  const engine = createOfflineQueueEngine(storage, {
    sleep: async (ms) => {
      delays.push(ms);
    },
    baseBackoffMs: 10,
  });
  await engine.init();

  await engine.enqueueWrite({
    op: 'POST transactions',
    method: 'POST',
    path: '/api/v1/transactions',
    payload: { amount: -5 },
    entity: 'transactions',
  });
  await engine.enqueueWrite({
    op: 'POST categories',
    method: 'POST',
    path: '/api/v1/categories',
    payload: { name: 'Coffee', type: 'expense' },
    entity: 'categories',
  });

  let catAttempts = 0;
  const firstRun = await engine.syncQueue(async (item) => {
    if (item.entity === 'transactions') {
      return { status: 400, error: 'amount must be > 0' };
    }
    catAttempts += 1;
    return { status: 503, error: 'service unavailable' };
  });

  assert.equal(firstRun.dropped, 1);
  assert.equal(firstRun.remaining, 1);
  assert.equal(catAttempts, 3);
  assert.deepEqual(delays, [10, 20]);
  assert.ok(engine.getState().toastMessage?.includes('amount must be > 0'));
  assert.equal(engine.getState().failedCount, 1);

  // Manual retry resets retry_count and completes when backend recovers
  const retryRun = await engine.syncQueue(
    async () => ({ status: 201, data: { id: 'uuid-cat-ok' } }),
    { manual: true }
  );
  assert.deepEqual(retryRun, { synced: 1, dropped: 0, remaining: 0 });
  assert.equal(engine.getState().pendingCount, 0);
  assert.ok(engine.getState().lastSyncedAt);
});

test('offlineQueue scopes optimistic tx cache by date range and clearAll wipes state on signOut', async () => {
  const storage = createMemoryStore();
  const engine = createOfflineQueueEngine(storage, { sleep: async () => {} });
  // Concurrent init() calls share one promise without clobbering
  await Promise.all([engine.init(), engine.init()]);

  await engine.saveReadCache('/api/v1/transactions?month=2026-11&first_day=1', {
    start_date: '2026-11-01',
    end_date: '2026-11-30',
    items: [],
    totals: { income: 0, expense: 0, balance: 0 },
  });
  await engine.saveReadCache('/api/v1/transactions?month=2026-12&first_day=1', {
    start_date: '2026-12-01',
    end_date: '2026-12-31',
    items: [],
    totals: { income: 0, expense: 0, balance: 0 },
  });
  await engine.saveReadCache('/api/v1/transactions/search?limit=50&offset=0', {
    items: [],
    total_count: 25,
    limit: 50,
    offset: 0,
  });

  await engine.enqueueWrite({
    op: 'POST transactions',
    method: 'POST',
    path: '/api/v1/transactions',
    payload: { type: 'expense', amount: 80, base_amount: 80, category: 'Food', date: '2026-12-03', note: '' },
    entity: 'transactions',
    tempId: '-1',
    optimisticRecord: { id: '-1', type: 'expense', amount: 80, base_amount: 80, category: 'Food', date: '2026-12-03', note: '' },
  });

  const nov = await engine.getReadCache<{ items: unknown[] }>('/api/v1/transactions?month=2026-11&first_day=1');
  const dec = await engine.getReadCache<{ items: unknown[] }>('/api/v1/transactions?month=2026-12&first_day=1');
  const search = await engine.getReadCache<{ total_count: number }>('/api/v1/transactions/search?limit=50&offset=0');
  assert.equal(nov?.items.length, 0);
  assert.equal(dec?.items.length, 1);
  assert.equal(search?.total_count, 25);

  await engine.clearAll();
  assert.equal(engine.getQueue().length, 0);
  assert.equal(await storage.getItem(OFFLINE_QUEUE_KEY), null);
  assert.equal(await engine.getReadCache('/api/v1/transactions?month=2026-12&first_day=1'), null);
});

test('authCallback parses Supabase verify success/error params and normalizes redirect URL', () => {
  const verified = parseAuthCallbackFromUrl(
    'https://user.github.io/coin-collector-client/#access_token=abc&refresh_token=def&type=signup',
  );
  assert.equal(verified.status, 'verified');
  assert.equal(verified.type, 'signup');
  assert.equal(verified.hasTokens, true);

  const expired = parseAuthCallbackFromUrl(
    'https://user.github.io/coin-collector-client/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired',
  );
  assert.equal(expired.status, 'error');
  assert.equal(expired.errorCode, 'otp_expired');
  assert.equal(expired.errorDescription, 'Email link is invalid or has expired');

  assert.equal(
    buildEmailRedirectTo({ origin: 'https://user.github.io', pathname: '/coin-collector-client' }),
    'https://user.github.io/coin-collector-client/',
  );
  assert.equal(
    buildEmailRedirectTo({ origin: 'http://localhost:8081', pathname: '/' }),
    'http://localhost:8081/',
  );
});
