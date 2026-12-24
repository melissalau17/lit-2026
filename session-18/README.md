# Session 18 — Angular Fundamentals: Components

**Tradebook** is an Angular portfolio viewer that completes all three Session 18 assignments. It is a standalone client-side educational application, not a connection to a brokerage or live stock market. It does not require Session 16 or Session 17, Docker, Java, or API credentials.

## Prerequisites and setup (macOS)

Install a supported Node.js version: Node 22.22.3+, 24.15+, or 26.x (within the corresponding major release). Node 24 LTS is recommended. Check your versions:

```bash
node -v
npm -v
```

Download and extract the ZIP (folder: `session-18-complete`). If the project is new, rename the folder to `session-18` and move it into your course repository.

If you already installed the earlier 18.1–18.2 version, stop the dev server and back up any edits before updating. The complete version can be copied over the earlier project with the following command (from macOS, assuming the archive was extracted in Downloads):

```bash
rsync -av --dry-run ~/Downloads/session-18-complete/ ~/lit-2026/session-18/
rsync -av ~/Downloads/session-18-complete/ ~/lit-2026/session-18/
```

The second command overwrites matching source and documentation files but does not delete unrelated files. Review the dry-run output. If you modified the earlier implementation, merge your changes rather than overwriting them.

```bash
cd ~/lit-2026/session-18
npm ci --include=dev
npm start
```

If you prefer to run the extracted complete project directly from Downloads, use `cd ~/Downloads/session-18-complete`.

Open **http://localhost:4200**. Keep the terminal running. To stop the dev server, press Ctrl+C. Angular CLI 22.3.2 and all dependencies are declared locally; no global CLI installation is needed. The lockfile fixes the resolved dependency versions.

## Exercise 18.1 — Reusable Trading Stock Card

Implementation: `src/app/components/stock-card/`.

A standalone component receives typed holding data via `@Input({ required: true })`. It renders:
- Stock symbol and company name.
- Current price and daily price change (amount and percentage).
- Trading volume.
- Green positive and red negative price changes, with signed numeric values so the information is not conveyed by color alone.
- Shares, original purchase price, position market value and unrealized P/L.

It also emits its symbol via `@Output() remove` instead of mutating the parent state.

The component was scaffolded using the Angular CLI with the classic naming convention:

```bash
npm run ng -- generate component components/stock-card
```

This command is shown for learning; the completed component already exists, so do not regenerate it.

### Daily price change formulas

- Amount = current price − previous close
- Percentage = (amount / previous close) × 100

The previous close is separate from the purchase price. For the sample AAPL holding, the current price is $155.25, previous close is $153.70 and purchase price is $150.00. The daily change is +$1.55 (+1.01%), while the position's unrealized profit is $525.

## Exercise 18.2 — Simple Portfolio Viewer

Implementation: `src/app/components/portfolio-viewer/`.

The parent component owns an array of typed holdings and displays them with the required `*ngFor` directive and a symbol-based `trackBy`. It provides summary figures, an add-holding form, per-card removal, an empty state, and a reset-sample button. Angular FormsModule provides two-way binding for the quantity and price inputs; the component validates all values before changing the portfolio.

The component was generated using Angular CLI:

```bash
npm run ng -- generate component components/portfolio-viewer
```

The application uses Angular 22 standalone components, Zone.js and explicit `ChangeDetectionStrategy.Eager` to align with the module's examples. Angular has deprecated `*ngFor` in favor of `@for`, but this exercise specifically requests `*ngFor` and the pinned Angular version still supports it.

### Initial test data

| Symbol | Shares | Purchase price | Current price | Market value | Unrealized P/L |
|---|---:|---:|---:|---:|---:|
| AAPL | 100 | $150.00 | $155.25 | $15,525.00 | +$525.00 |
| GOOGL | 50 | $2,800.00 | $2,850.00 | $142,500.00 | +$2,500.00 |
| MSFT | 200 | $300.00 | $310.50 | $62,100.00 | +$2,100.00 |
| TSLA | 75 | $220.00 | $215.80 | $16,185.00 | −$315.00 |
| **Total** | | | | **$236,310.00** | **+$4,810.00** |

Total investment is $231,500.00; the unrealized return on cost is +2.08%.

- Position value = shares × current price
- Cost = shares × purchase price
- Portfolio value = sum of all position values
- Total P/L = portfolio value − total investment
- Return on cost = (total P/L / total investment) × 100, or 0% when no holdings are present

### Manual verification

1. On page load, verify four cards, total value $236,310, and total P/L +$4,810.
2. Choose AMZN, enter 10 shares and override purchase price to $180. Click **Add holding**.
3. The new holding has a simulated price of $185.20. Confirm five cards, total value $238,162, investment $233,300, P/L +$4,862.
4. Use **Remove AMZN**. Confirm the initial totals return.
5. Try adding without selecting a stock, with zero or fractional shares, or a zero purchase price. Confirm a validation error and unchanged holdings.
6. Remove all four stocks. Confirm an empty state, zero portfolio value and 0.00% P/L.
7. Click **Reset sample** to restore the sample.
8. Resize the browser to mobile, tablet and desktop. Confirm one, two, and four cards per row at 390/768/1440 px, no horizontal overflow, and keyboard-visible focus.

## Exercise 18.3 — Angular Trading Dashboard

Implementation: `src/app/components/trading-dashboard/`.

Open the **Dashboard** tab in the top navigation. It demonstrates the module's trading dashboard example, using the existing stock card in a details mode to reuse the Exercise 18.1 component.

Features:
- Automatic simulated quote/volume updates every three seconds.
- Price changes within ±2% per tick (rounded to cents); volume changes within ±5% (rounded to whole units).
- Summary of current portfolio value, investment, unrealized P/L and percentage return. The original investment does not change during quote updates.
- Select a stock to reveal shares owned, purchase/current prices, original cost, market value, volume and position P/L.
- Pause/resume price updates and reset to the original sample.
- `ngOnInit` starts the interval; `ngOnDestroy` clears it. Repeated starts are guarded against multiple intervals. Selection uses a symbol instead of retaining an outdated object, so details update alongside the quotes.

Exercise 18.1 and 18.2 remain available in the **Portfolio** tab. The pages use independent sample state: switching views preserves edits in Portfolio, but Dashboard tracks its four original sample positions and starts a new simulation whenever its component is entered. Resetting Dashboard pauses it. No changes are written to a backend.

### Dashboard verification

1. Select **Dashboard**. Confirm the simulation runs automatically and the update counter increments every three seconds.
2. Confirm current price, volume, market value and P/L react to updates while total investment remains $231,500.
3. Press **Pause updates**. Confirm the counter no longer increments; select **Resume updates** to continue.
4. Click **View details** on AAPL. Confirm details use the latest price and P/L; the panel receives focus, and closing returns focus to the selected stock's button.
5. Select **Reset simulation**. Confirm original totals ($236,310 value, +$4,810 P/L), zero updates, no selected position and a paused feed.
6. Switch to Portfolio, then back to Dashboard; the destroyed dashboard is recreated without additional running timers. Portfolio edits are preserved while switching.
7. Check mobile, tablet and desktop layouts.

## Automated verification

From the project directory, open a second terminal (or stop the dev server):

```bash
npm run typecheck
npm run build
npm test
```

- Typecheck: strict TypeScript and Angular template checks.
- Build: optimized production bundles in `dist/session-18/browser/`.
- Unit tests (Vitest/Angular TestBed): calculation helpers, rendered stock cards, event output, portfolio changes, errors, reset and application integration.

Install the Playwright browser once:

```bash
npx playwright install chromium
npm run test:e2e
```

The Playwright suite starts its own development server at port 4201, leaving the regular port 4200 available. It checks rendering, add/remove, form validation, focus, quote timers, position selection, switching views and three responsive viewport sizes. For interactive debugging, run `npm run test:e2e -- --headed` (the browser closes when each test finishes).

### Recorded results

The final project was verified on Linux with Node.js 24.24.0 and Angular CLI 22.3.2:

| Check | Result |
|---|---|
| Strict TypeScript / Angular template check | Passed |
| Production build | Passed |
| Unit tests | 27 passed / 0 failed |
| Playwright Chromium tests | 15 passed / 0 failed |
| Total automated tests | 42 passed |

The bundled browser in the verification environment was unavailable, so the browser suite was run using Chromium 158 (via the configurable executable path) instead. On macOS, install the normal Playwright Chromium with the command above. The supplied `verification.txt` records the successful final runs.

## Project structure

```text
session-18/
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── stock-card/
│   │   │   ├── portfolio-viewer/
│   │   │   └── trading-dashboard/
│   │   ├── models/stock.ts
│   │   ├── app.component.ts
│   │   ├── app.component.html
│   │   ├── app.component.css
│   │   └── app.config.ts
│   ├── styles.css
│   └── main.ts
├── tests/
│   ├── portfolio.spec.ts
│   └── dashboard.spec.ts
├── playwright.config.ts
├── angular.json
├── package.json
├── package-lock.json
├── verification.txt
└── README.md
```

## Discovery questions

**Why use Angular?** Components split a complex interface into reusable parts; TypeScript enforces type contracts, while the CLI provides compilation and testing tools.

**How do components organize a large application?** Each component has a TypeScript class, HTML view, and scoped CSS. The parent stores the portfolio, sends each holding as input to a card, and handles remove events from that card. This keeps the card reusable and separates rendering from portfolio management.

## Limitations and design decisions

- The Portfolio tab uses static simulated fixtures. Dashboard uses a timed simulation, not live financial-market quotations.
- The viewer tracks holdings, not a cash account or real trades. Adding/removing a holding does not execute an order; P/L is unrealized.
- The form uses six available sample securities. It prevents duplicate symbols and supports positive whole-share quantities only. Reloading the page restores the starting data. Dashboard does not mirror Portfolio additions/removals; it is a separate lifecycle demonstration.
- All currency values are calculated using JavaScript numbers rounded to cents; a production trading application would need exact decimal arithmetic, market data validation and persistence.
- The UI includes labeled controls, visible focus and textual signs for gains/losses. This is not a comprehensive WCAG audit.


## Submit to GitHub

From your course repository root, check the status and stage only Session 18:

```bash
cd ~/lit-2026
git status --short
git add session-18/
git --no-pager diff --cached --stat
git --no-pager diff --cached --name-only
git diff --cached --check
```

Verify the staged list before committing. The project ignores `node_modules/`, Angular cache, `dist/`, and Playwright-generated results; commit the source, configuration, lockfile, tests, README and verification log.

```bash
git commit -m "Complete Session 18 Angular trading exercises"
git push
```

Submit the relevant GitHub repository or Session 18 folder link as instructed by the course platform. The separate grading rubric was not accessible outside the course; this implementation follows the supplied Session 18 module.
