# Session 18 — Angular Fundamentals: Components

**Tradebook** is an Angular portfolio viewer that completes both hands-on exercises in Session 18. It is a standalone client-side educational application, not a connection to a brokerage or live stock market. It does not require Session 16 or Session 17, Docker, Java, or API credentials.

## Prerequisites and setup (macOS)

Install a supported Node.js version: Node 22.22.3+, 24.15+, or 26.x (within the corresponding major release). Node 24 LTS is recommended. Check your versions:

```bash
node -v
npm -v
```

Download and extract the ZIP. Move the entire `session-18` folder into your `lit-2026` directory if that is where you keep the course.

```bash
cd ~/lit-2026/session-18
npm ci --include=dev
npm start
```

If you prefer to run from Downloads, change the first command to `cd ~/Downloads/session-18`.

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

The Playwright suite starts its own development server at port 4201, leaving the regular port 4200 available. It checks live browser rendering, add/remove, form validation, keyboard access, and three responsive viewport sizes. For interactive debugging, run `npm run test:e2e -- --headed` (the browser closes when each test finishes).

### Recorded results

The final project was verified on Linux with Node.js 24.24.0 and Angular CLI 22.3.2:

| Check | Result |
|---|---|
| Strict TypeScript / Angular template check | Passed |
| Production build | Passed |
| Unit tests | 17 passed / 0 failed |
| Playwright Chromium tests | 8 passed / 0 failed |
| Total automated tests | 25 passed |

The bundled browser in the verification environment was unavailable, so the browser suite was run using Chromium 158 (via the configurable executable path) instead. On macOS, install the normal Playwright Chromium with the command above. The supplied `verification.txt` records the successful final runs.

## Project structure

```text
session-18/
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── stock-card/
│   │   │   └── portfolio-viewer/
│   │   ├── models/stock.ts
│   │   ├── app.component.ts
│   │   ├── app.component.html
│   │   ├── app.component.css
│   │   └── app.config.ts
│   ├── styles.css
│   └── main.ts
├── tests/portfolio.spec.ts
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

- Prices, previous closes and volumes are static simulated examples, not real quotations. Exercise 18 does not require a live quote stream.
- The viewer tracks holdings, not a cash account or real trades. Adding/removing a holding does not execute an order; P/L is unrealized.
- The form uses six available sample securities. It prevents duplicate symbols and supports positive whole-share quantities only. Reloading the page restores the starting data.
- All currency values are calculated using JavaScript numbers rounded to cents; a production trading application would need exact decimal arithmetic, market data validation and persistence.
- The UI includes labeled controls, visible focus and textual signs for gains/losses. This is not a comprehensive WCAG audit.
