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
import { transactionsToCSV, transactionsToJSON } from '../exportData.ts';
import { formatCurrency } from '../format.ts';
import { createLatestRequestGuard } from '../latestRequest.ts';
import { resolveTheme } from '../theme.ts';
import { getTranslations, formatMonthDisplay } from '../i18n.ts';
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
    category: 'Food',
    date: '2026-02-10',
    note: 'Lunch',
  });
  assert.equal('id' in dto, false);
  assert.equal('user_id' in dto, false);
});

test('mapCategoryToUpsertDTO strips extra fields', () => {
  const dto = mapCategoryToUpsertDTO({
    id: 'c1',
    user_id: 'u1',
    name: ' Coffee ',
    type: 'expense',
    icon: ' ☕ ',
  });
  assert.deepEqual(dto, { name: 'Coffee', type: 'expense', icon: '☕' });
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
  assert.equal(lines[0], 'id,date,type,category,amount,note');
  assert.ok(csv.includes('"Food, ""Drinks"""'));
  assert.ok(csv.includes('"\'=SUM(A1:A2)\nline2"'));
  assert.ok(csv.includes("'+Bonus"));

  const parsed = JSON.parse(transactionsToJSON(rows));
  assert.equal(parsed.length, 2);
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
