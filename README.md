# CoinCollector Client

Cross-platform React Native client (Expo + `react-native-web`) with **strict MVVM separation**, targeting **Mobile** (iOS/Android), **Web** (GitHub Pages), and **Mac/Windows** (installable PWA) from one codebase on 100% free tiers.

## MVVM Architecture & Folder Structure

```text
coin-collector-client/
├── .github/workflows/deploy.yml   # Auto-test, export web with baseUrl, deploy to GitHub Pages
├── app.config.ts                  # Expo config with experiments.baseUrl & PWA web metadata
├── public/manifest.json           # Web App Manifest for Mac/Windows PWA install
├── App.tsx                        # Thin root shell wiring ViewModels to Views
├── src/
│   ├── types/                     # MODEL: Strict TypeScript DTOs & domain types
│   ├── services/                  # MODEL: Supabase Auth client, REST API client, AsyncStorage
│   ├── utils/                     # MODEL: Pure mappers, date-range math, CSV/JSON export, formatting
│   ├── hooks/                     # VIEWMODEL: Custom hooks holding all state, API calls & logic
│   ├── views/                     # VIEW: Page-level presentational screens (zero service/fetch calls)
│   └── components/                # VIEW: Reusable stateless UI widgets (SummaryCard, BarChart, Modal)
├── .env.example
└── .gitignore
```

- **Never embeds a Supabase secret key:** Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are used for Supabase Auth. All transaction/category/report/budget/recurring requests go to `EXPO_PUBLIC_API_BASE_URL` (the Go Cloudflare Worker) with the user's Supabase Bearer JWT.

## Features & UX Tradeoffs

- **Date Picker (`useDatePicker` + `DatePickerField`):** Uses `@react-native-community/datetimepicker` on iOS/Android and native `<input type="date" max={today}>` on Web, keeping `Today`/`Yesterday` quick chips and rejecting impossible or future transaction dates. _Tradeoff vs `react-native-calendars`:_ native OS pickers keep the web bundle small and match platform ergonomics, at the cost of platform-native picker chrome rather than a single custom-themed calendar grid.
- **Transaction Detail:** Desktop (`>=768px`) renders a side detail panel next to the ledger; mobile renders a Bottom Sheet showing amount, type, category + icon, date, note, `created_at`, `updated_at`, Edit (reusing the transaction Bottom Sheet), and confirmed Delete.
- **Budgets (`useBudgets` + `BudgetsView`):** Monthly/yearly overall and per-category budgets aligned with `firstDayOfMonth`, with green (`<70%`), amber (`70–90%`), and red (`>90%`/over) progress bars plus a summary widget in Reports.
- **Recurring Rules, Preview & Skip/Snooze (`useRecurring`, `useRecurringPreview`, `useRecurringPending`):** Reuses the transaction Bottom Sheet with frequency/interval/day-of-month/dates plus the idempotent **Salary / เงินเดือน** preset. Displays a projection-only **"Next 30 days"** preview per rule in `RecurringView` and a collapsed **"Upcoming (7 days)"** strip in Ledger (excluded from totals). When overdue occurrences exceed 36, `PendingRecurringBanner` + `PendingRecurringSheet` let users Confirm, Skip, Snooze (+1d/+3d/+7d), or bulk Confirm all / Skip all — working offline via `cc_offline_queue` op types `confirm_recurring`, `skip_recurring`, and `snooze_recurring`.
- **YoY / MoM Comparison (`useComparison` + `ComparisonCard`):** Embedded in Monthly and Yearly Reports with MoM/YoY toggle, signed delta arrows, `%` change (`New` when previous is 0), and a compact category-delta bar chart reusing `BarChart`, cached by `(mode, period, first_day, compare)`.
- **Page-Matched Shimmer Skeletons (`ShimmerBlock` + `SkeletonRows`):** Animated CSS gradient sweep on Web and shared native-driver pulse on iOS/Android across all 7 app pages (honoring reduced motion).
- **Global Search (`useSearch` + `SearchView`):** Debounced (300 ms) paginated search across all dates, notes, and categories (EN + TH), with type/category chips, date-range picker, and min/max base-amount filters; rows reuse `TransactionRow` and open `TransactionDetailPanel`.
- **Multi-Currency Transactions (`useFxRate` + `fxService`):** Optional per-transaction currency selector defaulting to the user's base currency, auto-fetching daily rates from `open.er-api.com` (fallback `frankfurter.app`) with manual override. Rates are persisted per transaction (`original_amount`, `exchange_rate`, `base_amount`) so history never drifts; ledger/detail display original + converted (e.g. `¥10,000 ≈ $68.50`) and CSV/JSON exports include all four fields.
- **Offline Queue (`NetworkProvider` + `useNetworkStatus` + `useOfflineQueue` + `SyncStatusBar`):** Client-only FIFO queue persisted at `cc_offline_queue` (IndexedDB on Web, `AsyncStorage` on iOS/Android) with per-query read cache, optimistic negative temp IDs reconciled to server UUIDs on sync, 4xx drop toast, and 5xx/network exponential backoff capped at 3 retries. Lazy recurring materialization is skipped while offline and resumes on reconnect.
- **Shared Trips (`TripsListView` + `TripDetailView` + Realtime + Offline):**
  1. **Create & Invite:** Open **Trips** (desktop sidebar or mobile bottom tab), create a trip with date range, `base_currency`, and optional budget, then invite members by email in `InviteMemberSheet` (idempotent in-app invite; no email sent).
  2. **Accept Invites:** Invited users see `PendingTripInviteBanner` at the top of the app and accept or decline in `PendingInvitesSheet` (works offline via optimistic `accept_trip_invite`/`decline_trip_invite` queue ops).
  3. **Record & Multi-Currency Display:** Record trip expenses/income via `TransactionFormModal` (`tripMode`) with `paid_by` picker (defaults to recorder), recorder's categories, and currency conversion to trip `base_currency`. Switch the trip header **Display Currency** (`useDisplayCurrency`) to view amounts as 2-line `original ≈ display` (`TripTransactionRow`) with trip base currency on long-press.
  4. **Personal Ledger Mirror Badge:** Each recorded trip transaction mirrors into the recorder's personal ledger with a `Trip` badge (`TransactionRow`) and a read-only `"Part of trip"` banner (`TransactionDetailPanel`) — edits are blocked both in UI and offline interceptor so changes happen inside the trip.
  5. **Realtime Indicator, Multi-Tab/Multi-Device Lifecycle & Offline Behavior:** `TripDetailView` shares one reference-counted Supabase Realtime channel (`trip_transactions` + `trip_members`) per `tripId` within a tab via `tripRealtime.ts` (`useTripRealtimeSync`), displaying `Live`, `Live (other tab)`, `Polling`, or `Offline`. On Web, `beforeunload` unsubscribes active channels cleanly, `BroadcastChannel('cc-trip-realtime')` dedupes duplicate 30s fallback polling timers across sibling browser tabs (cross-tab WebSocket sharing is intentionally not attempted; each tab/device subscribes independently via RLS + Postgres broadcast — close unused tabs on Supabase free tier since each open tab holds 1 Realtime connection), and `visibilitychange` (or `AppState` on native) pauses fallback polling timers when hidden and forces a refetch + reconnects `CLOSED` channels when returning after `>30s`. Trip CRUD, transaction, membership, lifecycle, and budget mutations (`create_trip_budget`, `update_trip_budget`, `delete_trip_budget`) enqueue in `cc_offline_queue`, reconcile `trip_id` and `trip_transaction_id` placeholders FIFO on reconnect, reflect in `SyncStatusBar`, and drop permanent `4xx`/`403` errors with a dismissible toast.
  6. **Trip Lifecycle & Ownership:** Owners can transfer ownership (`TransferOwnershipSheet`) or end a trip early (`End trip`) in Settings, and solo owners leaving automatically end the trip. Accepted members soft-leave (`Leave trip`), while owners with active peers see `Leave trip` disabled with `"Transfer ownership first"`. Ended trips show an `Ended` pill, disable transaction creation, and display an informational non-blocking note in personal `TransactionFormModal` when a date falls inside an ended trip.
  7. **Per-Category Trip Budgets & Settle-up:**
     - **Budgets Tab (`useTripBudgets` + `TripBudgetFormSheet`):** Shows overall **Spent of Total Budgeted** hero card, category spending `BarChart`, and per-category progress bars reusing green/amber/red thresholds (`<70%`, `70–90%`, `>90%`/over). Readable by all members; owner-only editing (hidden when `is_ended`). _Tradeoff:_ v1 uses owner's expense categories as the canonical category list.
     - **Settle-up Tab (`useSettleUp`):** Displays per-member balances (`Paid`, `Share`, `Balance` / `Owed to you` / `You owe`) and greedy minimal `From → To` transfers with 2-line display-currency `≈` conversion (or `"Nothing to settle"`). Soft-left members are excluded from the equal-share divisor (`Share: 0`) while keeping their `Paid` totals visible; read-only cached offline via `apiClient`.
  8. **Trip Export (`useTripExport` + `TripExportSheet`):** Accessible to all accepted members (including ended trips) from `TripDetailView -> Settings`. Supports CSV or JSON and optional `from`/`to` date range, exporting both `recorder_*` and `paid_by_*` user details for settle-up evidence via Web `Blob` download or native `Share.share`.
  - _Screenshots (placeholders):_ `docs/screenshots/trips-list.png`, `docs/screenshots/trip-detail-live.png`, `docs/screenshots/trip-txn-modal.png`.
  - _Out of Scope:_ Realtime settle-up updates, trip-specific categories, recurring rules inside trips, PDF/receipt-zip trip exports, and outbound emails.
- **PIN & Biometric App Lock (`lockService` + `useAppLock` + `LockScreen`):**
  - **Local-Only Security:** 6-digit PINs are salted & SHA-256 hashed (`expo-crypto`, never stored in plaintext) under `cc_lock_settings_v1` in `expo-secure-store` (native iOS/Android) or `localStorage` (Web). Server-side PIN storage and multi-device lock sync are intentionally out of scope.
  - **Biometric Hardware Variance & Fallback:** Feature-detects Face ID / Touch ID / Fingerprint via `expo-local-authentication` (`hasHardwareAsync` / `isEnrolledAsync`). A fallback PIN must be set first before enabling biometrics, and devices/browsers lacking enrolled biometrics fall back seamlessly to the 6-digit PIN keypad with an inline notice and cooldown backoff (`30s -> 60s -> 300s` capped after 5 failed attempts).
  - **Independent of Supabase Session:** Locking occurs locally on boot and after `lockAfterMinutes` (`0, 1, 5, 15, 30, 60`) of background/inactivity while leaving the Supabase session and offline sync queue active behind `LockScreen`. Signing out (or tapping **Forgot PIN? -> Sign out**) clears local lock settings so another account on the same device is never locked out; lost PINs are reset by signing out and back in.
- **Accounts / Wallets (`useAccounts` + `useAccountFilter` + `AccountsView` + `AccountFormSheet`):**
  - **Navigation Choice:** Desktop sidebar exposes **Accounts** as a primary nav item; mobile keeps its 4-destination bottom bar (`Ledger | Trips | + | Reports | Settings`) and places **Accounts** under **Settings** alongside `Budgets` and `Categories` to avoid crowding.
  - **Global Filter & Form Pickers:** `useAccountFilter` persists selection (`"all"` or account ID) at `cc_account_filter_v1` and drives `AccountFilterChips` (`AppChip` row) across `TransactionsView`, `ReportsView` (including `ComparisonCard`), `BudgetsView`, and `SearchView`. `TransactionFormModal` (`useTransactionForm`) defaults `account_id` to the active default account (disabled when only 1 account exists), while `BudgetsView` and recurring mode offer a nullable `All accounts` (`null`) or per-account picker.
  - **Shared Trips Excluded:** Trip forms and ledgers intentionally omit account selection in v1.

## Mac & Windows Desktop Path (Simplest Free Option + Tradeoff)

**Chosen path: Installable PWA from the GitHub Pages Expo Web deployment.**

- **How to install:** Open the deployed GitHub Pages URL in Chrome, Edge, or Safari (macOS Sonoma+), then click **Install CoinCollector** / **Add to Dock**.
- **Why this path:** Zero extra desktop build toolchain, zero maintenance, automatic updates on every `git push`, and **no macOS Gatekeeper or Windows SmartScreen unsigned-binary warnings** (which native wrappers like Tauri/Electron trigger without paid \$99+/yr code-signing certificates).
- **Tradeoff:** Runs inside the browser's standalone PWA shell rather than as an offline native binary with native OS menus or direct filesystem watchers.

## Local Run

```bash
cp .env.example .env
# Fill in EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY, EXPO_PUBLIC_API_BASE_URL=http://localhost:8787
npm install
npm test                # Jest test suite (hooks + services)
npm run test:audit      # Named debt audit suites (realtime 5-tab, offline 403, ended/deleted UI, Web PIN fallback)
npm run coverage        # Jest with >= 70% coverage gate on src/hooks + src/services
npm run i18n:check      # Scans src/views & src/components for hardcoded UI strings
npm run test:utils      # Pure utils Node test suite
npm run typecheck

# Web (http://localhost:8081)
npm run web

# Mobile (scan QR with Expo Go on iOS/Android)
npm start
```

> Make sure the backend's `ALLOWED_ORIGIN` matches `http://localhost:8081` during local web development.

## Auto-Deploy to GitHub Pages (GitHub Actions)

1. Push this directory as its own GitHub repository (`coin-collector-client`).
2. In GitHub **Settings -> Pages**, set **Source** to **GitHub Actions**.
3. Add **Repository Secrets** in **Settings -> Secrets and variables -> Actions**:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - `EXPO_PUBLIC_API_BASE_URL` (your deployed Cloudflare Workers URL, e.g. `https://coin-collector-backend.<subdomain>.workers.dev`)
4. Push to `main`. The workflow runs `npm run i18n:check`, `npm run typecheck`, `npm test -- --coverage` (enforcing **>= 70%** coverage on `src/hooks` + `src/services`), and `npm run test:utils`, exports the web bundle with `EXPO_PUBLIC_BASE_URL=/<repo-name>`, creates `.nojekyll` and `404.html`, and deploys to `https://<username>.github.io/<repo-name>/`.
5. Set the backend's `ALLOWED_ORIGIN` secret to `https://<username>.github.io` (origin only, no repo path or trailing slash).

## Free-Tier Limits to Know

- **Supabase Free Tier:** Projects automatically pause after **7 days of inactivity** (resume from the Supabase dashboard). Includes 500 MB Postgres storage, 50,000 MAUs, and 200 concurrent Realtime connections (client subscribes to one shared channel only while `TripDetailView` is mounted).
- **GitHub Pages:** 1 GB published site size, 100 GB/month soft bandwidth limit, 10 builds/hour, public repos on GitHub Free.
- **Cloudflare Workers Free Tier:** 100,000 requests/day, 10 ms CPU per request, 3 MB compressed Worker bundle limit (no Cron Triggers).
- **Public FX APIs & No Email (Free):** `frankfurter.app` primary (ECB daily rates, no key/quota) with `open.er-api.com` fallback; daily `(from, to, day)` cache in `AsyncStorage` (`cc_quick_fx_cache_v1`) and in-memory Worker isolate serves Quick FX offline conversions with a stale badge + `rate_date`. Trip invites are in-app only (no paid transactional email provider).

## Accounts Offline Queue, Ordering & Cache Semantics

- **Supported Account Offline Ops (`cc_offline_queue`):** `create_account`, `update_account`, `archive_account`, and `set_default_account` enqueue offline and update cached `/api/v1/accounts` reads optimistically; `SyncStatusBar` includes queued account ops in its pending count.
- **Default-Swap Ordering & Temp-ID Reconciliation:** `orderQueueForSync` guarantees `create_account` executes before any queued `set_default_account` or transaction/budget/recurring op referencing its negative temp ID (e.g. `"-1"`). After `create_account` returns a server UUID, `reconcileTempId` rewrites `account_id` placeholders across queued `create_transaction`, `update_transaction`, `create_budget`, `update_budget`, `create_recurring`, and `update_recurring` ops, updates active filters in `App.tsx`, invalidates `/api/v1/accounts` + `useAccounts`/`useAccountBalance` caches on any `account_id`-mutating sync, and invalidates `useTransactionDetail` cache when a transaction's `account_id` changes during reconciliation.
- **Defensive Currency Restriction & Backfill Notice:** Editing `account_id` on an already-synced transaction is blocked in both `useTransactionForm` / `TransactionFormModal` and `apiClient` offline writes if target account currency mismatches the user's base currency. First detection of a backfilled default `"Main"` account shows a one-time notice tracked at `cc_seen_default_account_v1`.

## Technical Debt & Guarantees

- **Migrations Are Forward-Only:** Backend `migrations/001`–`008` apply sequentially once (`coin-collector-backend/migrations/README.md`); local resets use `make db-reset` in the backend repo.
- **`backfill_default_accounts()` Is Idempotent:** Backfill SQL guards with `WHERE NOT EXISTS (... a.is_default)`, so repeated execution creates no duplicate `"Main"` accounts; client displays a one-time notice at `cc_seen_default_account_v1`.
- **Settle-Up Is Valid-but-Approximate:** Backend greedy matching zeros all balances with valid debtor → creditor non-negative transfers (verified on 5+ member fixtures; minimum-transfer min-cost-flow deferred).
- **Realtime Polling Dedupe Leader Rule:** When multiple sibling browser tabs share `BroadcastChannel('cc-trip-realtime')` for the same `tripId` and Realtime drops into polling fallback, foreground non-live candidates elect a single poller (`poll_claim` / `poll_release` / `poll_query`) using lexicographically smallest `tabId` (verified across 5 simulated tabs). Hidden/unmounted tabs immediately release leadership, and returning visible after `>30s` forces refetch + `CLOSED` channel resubscribe.
- **Ended-Trip Recurring Rule:** Personal recurring rules due during an ended trip materialize cleanly as normal personal rows (`trip_transaction_id = null`), never mirrored back into ended trips; trip-mirrored rows cannot be used as recurring templates (`400`). Ended trips stay visible read-only (hiding `+` FAB, Invite button, and pending invites for ended trips), while soft-deleted trips (`is_active: false`) are omitted from lists.
- **Owner-Transfer Offline 403 Behavior:** Permanent 4xx offline queue failures (such as `403` on a queued `update_trip` after ownership transfer) drop the op FIFO with a toast, clear stale optimistic caches for that entity, and notify `useTripDetail` to refresh authoritative server state.
- **Trip-Mirror Account-Currency Rule:** Trip mirrors always record in the recorder's default personal account currency via FX `base_amount` conversion so single-currency personal accounts remain valid.
- **Rate Limits (Backend Edge):** Cloudflare Workers enforces pre-auth `120` req/`60s` per `CF-Connecting-IP` (`API_LIMITER`) and post-auth `300` req/`60s` per `user_id` (`API_LIMITER_USER`, skipped on invalid JWTs), with `OPTIONS`/`/health` exempt and CORS + `Retry-After: 60` on `429`.
- **PIN Web Fallback Behavior:** On Web, `lockService.getBiometricAvailability()` requires both `window.PublicKeyCredential` and hardware/enrollment; when unavailable, `useAppLock` sets `biometricFallbackWarning`, blocks enabling biometric without fallback support, keeps the 6-digit PIN keypad active on `LockScreen`, and keeps `Forgot PIN? -> Sign out` reachable to clear local lock settings (`cc_lock_settings_v1`).
- **Coverage Floors & CI Gates:** Client Jest threshold is **`70%`** (`lines`/`statements`/`functions` on `src/hooks + src/services`), paired with `npm run i18n:check` (zero hardcoded UI copy), `npm run test:audit`, `npm run test:utils`, and `npm run typecheck`; Backend coverage floor is **`71.0%`** (`make test-cover` + `make audit`).
- **Recurring "This and Future" Split & Offline Ops:** `EditRecurringScopeSheet` (`scope` -> `TransactionFormModal` -> `confirm`) defaults `DatePickerField` to the next projected occurrence from `GET /api/v1/recurring/{id}/occurrences`. Offline writes enqueue `recurring_edit_this_occurrence` and `recurring_split_rule` (parent `end_date = occurrence_date - 1 day`, child `next_run_date = occurrence_date`, no double-generation across boundary/month-end/leap-year dates) with temp `rule_id` reconciliation for queued dependent actions.
- **Account Multi-currency Semantics:** Accounts can use distinct currencies (`THB`, `JPY`, `USD`, etc.). `AccountsView` shows `balance_native` prominently with `≈ balance_base` secondary line for foreign accounts, tapping navigates to `AccountDetailView` with native/base toggle and account-scoped ledger. `TransactionFormModal` locks personal transaction currency to the selected account with live FX preview (`≈ base`); `AccountFilterChips` shows `Totals in {currency}` + per-account `Show in {base}` toggle persisted via `useDisplayCurrencyForAccount` (`cc_account_display_v1`). Offline transaction enqueue validates currency against cached `account.currency` and rejects mismatches with a toast; budgets/recurring totals stay interpreted in personal base currency and trip mirrors keep recording in the recorder's default account currency.
- **Import Semantics (`useImport` + `ImportSheet`):** Both Personal (`SettingsView`) and Shared Trips (`TripDetailView` -> Settings for accepted members on non-ended trips) reuse `ImportSheet` with Web `<input type="file">` / native `expo-document-picker`, CSV/JSON template downloads, target-account picker, `auto_create_categories` toggle, server dry-run preview (`total_rows`, `valid_rows`, `duplicates`, 5-row sample, row-level errors), idempotent commit (`created`, `skipped_duplicates`, expandable `failed` details), and full ledger/trip/account cache invalidation. Import requires network connectivity and never enqueues offline.
- **Quick FX Checker (`useQuickFx` + `QuickFxSheet`):** Globally reachable via desktop sidebar header button, mobile top bar button, Web `Ctrl/Cmd+K` shortcut, and tappable `≈ ...` foreign-currency conversion previews inside `TransactionFormModal` (personal & `tripMode`). Uses backend `GET /api/v1/fx/convert` & `/currencies` (`frankfurter.app` primary, ECB daily rates, no key/quota), persists last-used pair (`cc_quick_fx_last_v1`), debounces at `300ms`, and falls back offline to `cc_quick_fx_cache_v1` with `rate_date` and a `Cached — may be outdated` badge.
- **Slip, Receipt & App Screenshot AI Capture (`useSlipCapture` + Consent/Privacy/Capture/Preview/Screenshot Sheets):**
  - **Consent & Privacy Notice:** Before the first analysis (`cc_slip_ai_consent_v1`, `SLIP_CONSENT_VERSION = 2` covering personal and shared-trip slip, receipt, or app-screenshot uploads), `SlipConsentSheet` explains in EN/TH that captured images are sent to Google Gemini (Free Tier — where Google may use submitted content to improve services and review by humans), CoinCollector strips EXIF and never persists images or receipt line items, and manual entry is always available. To re-prompt users after a future notice update, increment `SLIP_CONSENT_VERSION` in `src/services/slipConsentService.ts` (`getConsent()` treats older versions as `'unset'`). `SlipPrivacyNoticeSheet` links to Google's Generative AI Terms and Settings (`Settings -> Slip AI`, which also displays the Free Tier attribution + privacy notice link). Declining routes straight to manual entry with `"Slip AI is off — enter manually"` and an `"Enable slip AI"` link; never sends images without consent.
  - **Document Types, Multi-Transaction App Screenshots, Source-App Filter, Group Reconciliation & Limitations:** Entry points are labeled `Scan slip, receipt, or screenshot` (hidden in `recurringMode` and ended trips), opening `SlipCaptureSheet` (`Scan slip, receipt, or app screenshot`) with an `AppChip` selector for **Auto / Slip / Receipt / App screenshot** (`auto` default). Locked **one transaction per merchant** rule (never merged). Images downscale to max `1024px` longest edge and upload online-only to `POST /api/v1/slips/analyze` (**never** enqueued into `cc_offline_queue`; `422` maps to `No transactions detected — try again or enter manually`). `429` responses share `cc_slip_rate_limit_v1` countdown (`Try again in mm:ss`); `503` hides `Analyze`. Single-transaction responses open `SlipPreviewSheet`. Multi-transaction `app_screenshot` responses open `ScreenshotPreviewSheet` (`preview_multi -> importing -> done_multi`) with persistent partial-import summary (`Imported {x} · Skipped {y} · Failed {z}`), selectable `Retry failed ({n})` rows, and immediate pause + countdown on mid-import `429`. **Source-app filtering:** `SourceAppFilterChips` (`All`, `Grab`, `LINEMAN`, `foodpanda`, `Shopee`, `Lazada`, `Other`) sits under `AccountFilterChips` in `TransactionsView`, `SearchView`, and `ReportsView` (persisted at `cc_source_app_filter_v1`), showing `Totals in {app}` and wiring `source_app=` to list/search/reports (`ReportsView` also renders additive `by_source_app` breakdown when present). **Screenshot-group lifecycle & reconciliation:** At personal import time, `{screenshot_group_id, source_app, summary_total, transaction_count, currency, imported_at}` is saved locally in `cc_screenshot_groups_v1` (capped at `50` entries). `TransactionDetailPanel` fetches sibling rows via `GET /api/v1/transactions/groups/{id}`, shows `Group total`, and marks `Reconciled ✓` vs `Mismatch` (`"Group total no longer matches the screenshot — verify"` when deleted/edited). `SettingsView -> Screenshot groups` lists recent groups with an explicit confirm `Delete group` action that deletes personal rows and blocks with `"Part of a trip — delete from the trip"` if any sibling is trip-mirrored. **Limitations:** Cross-device group reconciliation is local-only (`cc_screenshot_groups_v1`), receipt line items are preview-only, WebP rejected (`400`), row merging/image persistence out of scope, and Google Free Tier data-use terms apply.
