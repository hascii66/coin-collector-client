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

- **Date Picker (`useDatePicker` + `DatePickerField`):** Uses `@react-native-community/datetimepicker` on iOS/Android and native `<input type="date" max={today}>` on Web, keeping `Today`/`Yesterday` quick chips and rejecting impossible or future transaction dates. *Tradeoff vs `react-native-calendars`:* native OS pickers keep the web bundle small and match platform ergonomics, at the cost of platform-native picker chrome rather than a single custom-themed calendar grid.
- **Transaction Detail:** Desktop (`>=768px`) renders a side detail panel next to the ledger; mobile renders a Bottom Sheet showing amount, type, category + icon, date, note, `created_at`, `updated_at`, Edit (reusing the transaction Bottom Sheet), and confirmed Delete.
- **Budgets (`useBudgets` + `BudgetsView`):** Monthly/yearly overall and per-category budgets aligned with `firstDayOfMonth`, with green (`<70%`), amber (`70–90%`), and red (`>90%`/over) progress bars plus a summary widget in Reports.
- **Recurring Rules, Preview & Skip/Snooze (`useRecurring`, `useRecurringPreview`, `useRecurringPending`):** Reuses the transaction Bottom Sheet with frequency/interval/day-of-month/dates plus the idempotent **Salary / เงินเดือน** preset. Displays a projection-only **"Next 30 days"** preview per rule in `RecurringView` and a collapsed **"Upcoming (7 days)"** strip in Ledger (excluded from totals). When overdue occurrences exceed 36, `PendingRecurringBanner` + `PendingRecurringSheet` let users Confirm, Skip, Snooze (+1d/+3d/+7d), or bulk Confirm all / Skip all — working offline via `cc_offline_queue` op types `confirm_recurring`, `skip_recurring`, and `snooze_recurring`.
- **YoY / MoM Comparison (`useComparison` + `ComparisonCard`):** Embedded in Monthly and Yearly Reports with MoM/YoY toggle, signed delta arrows, `%` change (`New` when previous is 0), and a compact category-delta bar chart reusing `BarChart`, cached by `(mode, period, first_day, compare)`.
- **Page-Matched Shimmer Skeletons (`ShimmerBlock` + `SkeletonRows`):** Animated CSS gradient sweep on Web and shared native-driver pulse on iOS/Android across all 7 app pages (honoring reduced motion).
- **Global Search (`useSearch` + `SearchView`):** Debounced (300 ms) paginated search across all dates, notes, and categories (EN + TH), with type/category chips, date-range picker, and min/max base-amount filters; rows reuse `TransactionRow` and open `TransactionDetailPanel`.
- **Multi-Currency Transactions (`useFxRate` + `fxService`):** Optional per-transaction currency selector defaulting to the user's base currency, auto-fetching daily rates from `open.er-api.com` (fallback `frankfurter.app`) with manual override. Rates are persisted per transaction (`original_amount`, `exchange_rate`, `base_amount`) so history never drifts; ledger/detail display original + converted (e.g. `¥10,000 ≈ $68.50`) and CSV/JSON exports include all four fields.
- **Offline Queue (`NetworkProvider` + `useNetworkStatus` + `useOfflineQueue` + `SyncStatusBar`):** Client-only FIFO queue persisted at `cc_offline_queue` (IndexedDB on Web, `AsyncStorage` on iOS/Android) with per-query read cache, optimistic negative temp IDs reconciled to server UUIDs on sync, 4xx drop toast, and 5xx/network exponential backoff capped at 3 retries. Lazy recurring materialization is skipped while offline and resumes on reconnect.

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
npm run coverage        # Jest with >= 60% coverage gate on src/hooks + src/services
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
4. Push to `main`. The workflow runs `npm run typecheck`, `npm test -- --coverage` (enforcing **>= 60%** coverage on `src/hooks` + `src/services`), and `npm run test:utils`, exports the web bundle with `EXPO_PUBLIC_BASE_URL=/<repo-name>`, creates `.nojekyll` and `404.html`, and deploys to `https://<username>.github.io/<repo-name>/`.
5. Set the backend's `ALLOWED_ORIGIN` secret to `https://<username>.github.io` (origin only, no repo path or trailing slash).

## Free-Tier Limits to Know

- **Supabase Free Tier:** Projects automatically pause after **7 days of inactivity** (resume from the Supabase dashboard). Includes 500 MB Postgres storage and 50,000 MAUs.
- **GitHub Pages:** 1 GB published site size, 100 GB/month soft bandwidth limit, 10 builds/hour, public repos on GitHub Free.
- **Cloudflare Workers Free Tier:** 100,000 requests/day, 10 ms CPU per request, 3 MB compressed Worker bundle limit (no Cron Triggers).
- **Public FX APIs (Free):** `open.er-api.com` (~1,500 req/day soft limit) with `frankfurter.app` fallback; cached per pair/day in memory and persisted on every transaction so history never requires re-fetching.
