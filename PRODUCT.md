# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

An individual tracking their own personal income and expenses across phone and desktop. Uses the phone for fast daily expense/income logging on the go, and Mac/Windows web (installed PWA) for monthly and yearly review, categorization, and export.

## Product Purpose

Give one person a fast, private, zero-subscription personal ledger that captures transactions in seconds on mobile and makes monthly cash flow, category spend, and yearly trends scannable at a glance on desktop. Success means logging takes minimal taps/keystrokes and opening the ledger immediately answers "where do I stand this billing month?".

## Positioning

Self-hosted personal finance tracker running 100% on free tiers (Expo + GitHub Pages PWA + Go Cloudflare Workers + Supabase Postgres with RLS) with strict client-side data ownership (instant CSV/JSON export, zero ads or third-party bank-link upsells).

## Operating Context

- **Mobile (iOS/Android via Expo):** quick on-the-go transaction entry, thumb-friendly bottom navigation, glanceable monthly balance and recent entries.
- **Desktop Web / Mac & Windows PWA:** wider workspace for monthly/yearly review, category maintenance, keyboard-friendly entry, and CSV/JSON export.
- **Billing cycle:** user-configurable `firstDayOfMonth` (1–28) and `currency` (stored locally via `AsyncStorage`), shifting the ledger and monthly report windows to match payday.

## Capabilities and Constraints

- **Core flows:** email/password auth (persisted session), month-filtered transaction ledger with running income/expense/balance totals, add/edit/delete transactions, per-user custom categories (name, type, icon), monthly category breakdown and yearly 12-month comparison reports, client-side CSV/JSON export, currency & billing-day settings.
- **Architecture constraint:** Strict MVVM separation (`src/types`, `src/services`, `src/utils` = Model; `src/hooks` = ViewModel; `src/views`, `src/components` = View). Views and components must never import services or call `fetch`.
- **Technical constraints:** Single Expo + `react-native-web` TypeScript codebase; must stay lightweight (no heavy native-only chart/UI libraries that break `expo export -p web` or bloat bundle); never embed Supabase secret keys.

## Brand Commitments

- Name: **CoinCollector**
- Existing icon assets: `assets/icon.png`, `assets/favicon.png`, `public/icon-192.png`, `public/icon-512.png`.
- Current UI is an early functional prototype treated as anti-reference for the visual redesign; product truth and MVVM structure remain intact.

## Evidence on Hand

- Live Expo + `react-native-web` client screens: `src/views/{AuthView,TransactionsView,CategoriesView,ReportsView,SettingsView}.tsx` and `src/components/{SummaryCard,BarChart,TransactionFormModal,TabBar}.tsx`.
- Live REST backend endpoints for auth, transactions, categories, and monthly/yearly reports.

## Product Principles

1. **Zero-friction capture:** Adding a transaction should default smartly (today's date, quick category chips, clear amount entry) and never hide validation or server errors.
2. **Immediate financial clarity:** Balance, income, and expense hierarchy plus period context must read in one glance without hunting through chrome.
3. **Earn familiarity across devices:** Adapt layout topology cleanly between phone (bottom tabs, touch ergonomics) and desktop web (side/rail navigation, structured multi-column summary + ledger).
4. **Honest states over placeholders:** Loading skeletons, instructive empty states, and crisp error banners instead of bare spinners or dead lists.
