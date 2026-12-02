# CoinCollector Design System

Visual system: **Pantone 14-4812 TCX Aqua Splash (`#85CCD1`)** accent on pure neutral **Consumer Surface** adaptive layout, supporting **Light/Dark** modes and **English (`en`) / Thai (`th`)**.

## Color Tokens (`src/utils/theme.ts`)

| Token | Light (`#F5F5F7` ground) | Dark (`#0E0E10` ground) | Usage |
|---|---|---|---|
| `ground` | `#F5F5F7` | `#0E0E10` | Pure neutral app canvas and web document background |
| `card` | `#FFFFFF` | `#18181B` | Elevated soft-cornered containers (`radius: 16–20px`) |
| `surface` | `#ECECEF` | `#232327` | Neutral icon wells, segmented track, secondary pills |
| `border` | `#E0E0E5` | `#2C2C32` | 1px card, input, and divider hairlines |
| `text` | `#111113` | `#F4F4F5` | Primary headings, labels, balances |
| `textSecondary` | `#52525B` | `#A1A1AA` | Descriptions, notes, inactive controls |
| `textMuted` | `#71717A` | `#7E7E87` | Dates, counts, placeholders |
| `action` | `#85CCD1` | `#85CCD1` | True Pantone Aqua Splash reserved for solid primary buttons, FAB, and selected day fill |
| `actionText` | `#0D2426` | `#0B1A1C` | High-contrast dark ink on `action` buttons (`~8.9:1` / `~9.8:1`) |
| `actionInk` | `#1B7A82` | `#85CCD1` | Accessible aqua text, icons, borders, and focus rings on light/dark surfaces (`~5.1:1` / `~9.8:1`) |
| `actionSoft` | `#E6F5F6` | `#162B2E` | Active nav pill, icon wells, and selected chip fill |
| `income` / `incomeSoft` | `#157347` / `#E8F5EE` | `#3FD088` / `#192920` | Money-in figures and inflow badges |
| `expense` / `expenseSoft` | `#C02E2E` / `#FDECEC` | `#F87171` / `#2D1B1B` | Money-out figures, outflow badges, errors |

## Typography & Numerals
- Platform system sans-serif across iOS (SF Pro), Android (Roboto), and Web for native clarity and Thai script legibility.
- All currency figures and step counters apply `fontVariant: ['tabular-nums']` so totals align vertically across rows and months.
- Scale: Primary balance `28px/800`, view titles `21–23px/800`, card figures `20px/800`, body/rows `14–15px/600–700`, metadata `12px/600`.

## Adaptive Layout Topology
- **Desktop / Tablet (`width >= 768px`):** Persistent `248px` left sidebar rail (`NavigationShell`) with primary `+ Add Transaction` CTA, 4 destinations, and cycle/account footer beside a `maxWidth: 1040` scrollable workspace.
- **Mobile (`width < 768px`):** Compact top brand/cycle bar + thumb-reachable bottom bar with 4 destinations flanking a raised center `+` quick-capture FAB (`52×52`, minimum `48px` hit targets on all tabs).

## Iconography & States
- Icons use `Feather` (`@expo/vector-icons/Feather`) exclusively — consistent stroke weight, single 56 KB font asset on web, zero raw emoji icons.
- Loading uses `SkeletonRows` instead of bare mid-screen spinners; empty ledger/filter/category states explain the next action with a direct CTA.

## Localization (`src/utils/i18n.ts`)
- Full bilingual `en` and `th` dictionary persisted in `AsyncStorage` (`AppSettings.language`) and switchable both on `AuthView` and `SettingsView`.
- Month headings, short dates, and currency strings format via `Intl` using `en-US` or `th-TH`.
