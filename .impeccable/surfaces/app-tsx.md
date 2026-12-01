---
version: 1
slug: "app-tsx"
primary_target: "App.tsx"
related_targets: ["src/views/AuthView.tsx","src/views/TransactionsView.tsx","src/views/CategoriesView.tsx","src/views/ReportsView.tsx","src/views/SettingsView.tsx"]
---

# CoinCollector Adaptive App Shell Brief

- **Scope:** Full authenticated app UI (`App.tsx`, `src/views/*`, `src/components/*`) plus `AuthView`
- **Visitor mode:** Operate
- **Platform:** Adaptive (Mobile iOS/Android Expo + Desktop Web / Mac & Windows PWA)
- **Requirements:** Warm Consumer Surface visual world, first-class Light + Dark mode (`system` / `light` / `dark`), bilingual Thai (`th`) & English (`en`) switcher, strict MVVM separation (zero `services/` or `fetch` in views/components).

## Direction contract

**THESIS:** CoinCollector treats personal cashflow as a calm, warm daily habit — refusing sterile cold-gray SaaS tables and neon dark-mode crypto dashboards in favor of warm paper surfaces (and warm espresso-charcoal in dark mode) where one saturated coral-orange accent marks every pressable action.

**OWN-WORLD:** Light palette uses warm alabaster ground (`#FAF4EC`), white soft-cornered cards (`#FFFFFF`, 16px radius), warm tint icon wells (`#F7EBDD`), subtle warm borders (`#E7DACB`), espresso ink (`#2B241F` / `#6F625A`); Dark palette uses warm espresso-charcoal ground (`#171412`), lifted umber cards (`#221E1B`), recessed wells (`#2E2824`), warm border (`#3A322C`), cream ink (`#F5EFE8` / `#B5A99E`). Single action accent `#D8491D` (dark `#F06A3E`) appears strictly on primary CTAs, active nav, and focused inputs; semantic income (`#1F6E52` / `#34D399`) and expense (`#C23B22` / `#F87171`) carry cashflow polarity. Consistent Feather vector line icons and `tabular-nums` currency alignment everywhere.

**STORY:** Opening CoinCollector immediately shows where this payday billing cycle stands (Net Balance, Money In, Money Out) and lets the user log a transaction in seconds via the always-reachable `+` capture button, filter or search entries, review monthly/yearly breakdowns, and switch theme (`system`/`light`/`dark`) or language (`EN`/`TH`) cleanly.

**FIRST VIEWPORT:** Desktop (`>=768px`) renders a `240px` left sidebar rail (brand, primary `+ Add Transaction` CTA, 4 nav destinations, cycle/currency/account footer) beside a `maxWidth: 1040` Ledger workspace with period switcher, asymmetric 3-card cashflow summary (Net Balance leading), filter/search + export bar, and date-grouped rows with category icon tiles. Mobile (`<768px`) collapses to a clean top bar and thumb-reachable bottom bar with 4 destinations flanking a raised center `+` quick-capture button.

**FORM:** Warm Consumer Surface (`digital-design-canon-warm-consumer-app-surface`), winning challenger in Operate direction round, `seed:e10c9321b7465b36`.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
