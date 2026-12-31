# Tradebook — Session 20: Expressions & Directives

A standalone Angular trading dashboard covering the three hands-on activities
from Session 20. The Portfolio, Watchlist and Order ticket views share the
same Tradebook navigation and responsive design.

All quotes, holdings and orders are educational simulations. No real exchange,
account, investment transaction or live market data is involved.

## Getting started

Requirements: Node.js 24.15.0 or later in the 24.x line (or another compatible
Node release listed in `package.json`) and npm. This project uses Angular 22.3.2
with standalone components and strict template checks.

Extract the ZIP into your existing course repository. On macOS:

```bash
cd ~/lit-2026/session-20
node -v
npm ci --include=dev
npm start
```

Open http://localhost:4200. Stop the server with Ctrl+C.
No previous session project, global Angular CLI, database, Docker, or API key
is required.

## Activity 1 — Portfolio Dashboard Component

File: `src/app/components/portfolio-dashboard/portfolio-dashboard.component.ts`
and its HTML/CSS files.

- Conditional market status via traditional `*ngIf`. Close/open the simulated
  market to hide/show Buy and Sell actions.
- Positions rendered with `*ngFor` and `trackBySymbol`.
- Combined symbol/company search, sector selection and profitable-only checkbox
  using `[(ngModel)]`.
- Dynamic profit/loss classes with `[ngClass]` and styles with `[ngStyle]`.
- Currency and number pipes for values, share counts, percentages and P&L.
- Portfolio-wide totals and sector allocation remain unchanged by view filters.
- Buy/Sell buttons open the simulated order ticket, prefilling security and side.

### Test the course sample

| Metric | Expected value |
| --- | ---: |
| Total portfolio value | $255,443.75 |
| Total cost basis | $254,200.00 |
| Unrealized P&L | +$1,243.75 |
| Portfolio return | +0.49% |
| Positions | 5 |

For AAPL: 150 shares × $155.25 = $23,287.50 market value.
The average cost is $145.50 per share; unrealized P&L equals $1,462.50.

```text
Position value = shares × current price
Position P&L = shares × current price − shares × average cost
Position P&L (%) = position P&L / position cost basis × 100
Portfolio P&L = sum of all position P&L
Portfolio return (%) = portfolio P&L / total cost basis × 100
```

## Activity 2 — Stock Watchlist Component

File: `src/app/components/stock-watchlist/stock-watchlist.component.ts`
and its HTML/CSS files.

- Add/remove stocks using the market catalog. Duplicate and unknown symbols are
  rejected.
- Search by symbol/company and sort by added order, symbol A–Z, price,
  percentage change or volume.
- Price and volume simulation every three seconds using RxJS `interval`.
  Pause and Resume control the subscription; leaving the view calls
  `ngOnDestroy()`, which unsubscribes. Reset restores the initial sample and
  pauses the feed.
- Positive, negative and neutral styles use class and style bindings.
- Template syntax selector demonstrates both versions without resetting
  watchlist membership, filters, prices, sorting or the running timer.

Traditional version:

```html
<li *ngFor="let stock of filteredStocks; trackBy: trackBySymbol">
  {{ stock.symbol }}
</li>
```

Modern Angular control-flow version:

```html
@for (stock of filteredStocks; track stock.symbol) {
  <li>{{ stock.symbol }}</li>
} @empty {
  <li>No matching stocks</li>
}
```

These excerpts omit the shared row template for clarity. The executable
component uses the same row markup in both implementations through
`ngTemplateOutlet`. Tracking the unique symbol keeps DOM identity stable
within each rendering mode when prices or sorting change. Switching modes
recreates the list structure but keeps the component state.

Percentage change is relative to the previous simulated quote, not the
previous trading day's close. The quote feed changes prices by approximately
±1% per tick and volume by approximately ±5%. It is independent of the static
portfolio values and order-ticket reference prices.

## Activity 3 — Trading Order Form

File: `src/app/components/trading-order-form/trading-order-form.component.ts`
and its HTML/CSS files.

The form supports Buy/Sell and Market, Limit, or Stop orders, with a live preview.

- Market: estimated amount is quantity × the sample reference quote.
- Limit: the limit price field appears, and the preview uses that price.
- Stop: the trigger price field appears, and the preview uses that price.
- Changing type clears hidden limit/stop values.
- The selected stock must be recognized, quantity must be a positive whole
  safe integer, and any required price must be finite and at least $0.01.
- Invalid forms and closed-market forms cannot record orders.
- Submitting a valid form displays local simulation feedback, never sends a real
  order or modifies holdings. The preview excludes fees and is not a fill
  guarantee.

The Modern implementation uses `@if` for validation and `@switch` for
order-type visibility:

```html
@if (!quantityValid) {
  <p>Quantity must be a whole number of at least 1.</p>
}
@switch (orderType) {
  @case ('Market') { <ng-container [ngTemplateOutlet]="marketInfo" /> }
  @case ('Limit') { <ng-container [ngTemplateOutlet]="limitField" /> }
  @case ('Stop') { <ng-container [ngTemplateOutlet]="stopField" /> }
}
```

The Traditional selector displays the same fields and validation using
`*ngIf`, `[ngSwitch]` and `*ngSwitchCase`. Both modes share component data,
validation rules and field templates.

Use these sample inputs to check the preview:
AAPL, 2 shares, Market → $310.50;
Limit, $150.00 → $300.00;
Stop, $160.00 → $320.00.

## Learning objective review

### Why use expressions and directives?

Expressions bind changing data to templates; Angular synchronizes the rendered
UI with component state. Directives and control-flow blocks let the dashboard
display, hide, repeat and style elements without manually modifying the DOM.

### What are the four types of binding?

| Binding | Example | Purpose |
| --- | --- | --- |
| Interpolation | `{{ position.symbol }}` | Display a value |
| Property | `[disabled]="!canSubmit"` | Update an element property |
| Event | `(click)="clearFilters()"` | React to interaction |
| Two-way | `[(ngModel)]="searchTerm"` | Keep input and state synchronized |

### When to use structural versus attribute directives?

Traditional structural directives such as `*ngIf`, `*ngFor` and
`*ngSwitchCase` create/remove views. Modern Angular uses built-in blocks
`@if`, `@for` and `@switch` for equivalent control flow. Attribute
directives such as `ngClass` and `ngStyle` change existing elements'
appearance or behavior rather than creating/removing their views. Currency and
number pipes format output without changing the underlying data.

## Manual testing checklist

1. Portfolio: confirm the five sample positions and expected totals. Filter
   Technology + Profitable only (AAPL and MSFT); search Microsoft; clear filters.
2. Close the simulated market and confirm position actions disappear. Open the
   market and select Buy or Sell for a stock; confirm the order ticket is prefilled.
3. Watchlist: add Amazon, remove it, filter and sort. Switch Modern to
   Traditional and back without losing current data. Wait for price updates,
   then Pause/Resume. Navigate away and return to a fresh initial watchlist.
4. Order ticket: choose AAPL, quantity 2, and confirm the Market preview.
   Change to Limit and Stop, check field visibility and invalid-input
   messages, and check the corresponding previews. Switch template syntax
   with the form filled. Record a simulated order and verify the local message.
5. Keyboard: Tab through navigation, fields and buttons. Use Enter or Space to
   activate controls, including the watchlist add button. Verify focus visibility.
6. Inspect Portfolio, Watchlist and Order ticket at 390px, 768px and 1440px.

## Automated testing

```bash
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Vitest covers component calculations, filtering, sorting, price simulations,
timer cleanup, form validation and integration. Playwright covers actual browser
interactions, keyboard focus, dynamic template branches and responsive layouts
on mobile/tablet/desktop. Playwright automatically launches a separate server
on port 4201; running the normal app on 4200 is optional.

To run a single test:

```bash
npx playwright test tests/dashboard.spec.ts --grep "keyboard users"
```

The keyboard test explicitly waits for the clear/add controls to appear before
pressing Tab. To debug visually, add `--headed` or use `--debug`.

See `verification.txt` for the recorded verification results.
These tests are not a complete accessibility audit.

## Project structure

```text
session-20/
├── src/app/
│   ├── app.component.{ts,html,css,spec.ts}
│   ├── components/
│   │   ├── portfolio-dashboard/
│   │   ├── stock-watchlist/
│   │   └── trading-order-form/
│   └── models/
│       ├── portfolio.ts
│       ├── stock-quote.ts
│       └── stock-quote.spec.ts
├── src/styles.css
├── tests/dashboard.spec.ts
├── angular.json
├── playwright.config.ts
├── package.json
├── package-lock.json
├── README.md
└── verification.txt
```

## Scope and limitations

All monetary values are USD course fixtures. Market status is a manual
simulation switch. The portfolio is a static example and the watchlist price
feed and order preview use independent simulation references. Order recording
is local feedback only; no holdings, balances, transaction history, backend,
authentication or investment execution are implemented. Only the market status
is shared across views. Navigating away destroys view-local state; changing
the syntax within an activity does not destroy that activity's component.

## GitHub submission

From the root of the course repository, after local verification:

```bash
cd ~/lit-2026
git status
git add session-20/
git --no-pager diff --cached --stat
git diff --cached --check
git commit -m "Complete Session 20 expressions and directives exercises"
git push
```

Review staged files before committing; `.gitignore` excludes dependencies,
compiled files, caches and generated Playwright results.
