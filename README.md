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

- **Never embeds a Supabase secret key:** Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are used for Supabase Auth. All transaction/category/report requests go to `EXPO_PUBLIC_API_BASE_URL` (the Go Cloudflare Worker) with the user's Supabase Bearer JWT.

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
npm test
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
4. Push to `main`. The workflow runs `npm run typecheck`, `npm test`, exports the web bundle with `EXPO_PUBLIC_BASE_URL=/<repo-name>`, creates `.nojekyll` (required so GitHub Pages serves Expo's `_expo/` assets) and `404.html`, and deploys to `https://<username>.github.io/<repo-name>/`.
5. Set the backend's `ALLOWED_ORIGIN` secret to `https://<username>.github.io` (origin only, no repo path or trailing slash).

## Free-Tier Limits to Know

- **Supabase Free Tier:** Projects automatically pause after **7 days of inactivity** (resume from the Supabase dashboard). Includes 500 MB Postgres storage and 50,000 MAUs.
- **GitHub Pages:** 1 GB published site size, 100 GB/month soft bandwidth limit, 10 builds/hour, public repos on GitHub Free.
- **Cloudflare Workers Free Tier:** 100,000 requests/day, 10 ms CPU per request, 3 MB compressed Worker bundle limit.
