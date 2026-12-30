# Tradebook — Session 19: Component Lifecycle and Data Binding

An Angular stock watchlist demonstrating component lifecycle hooks, all four
types of Angular data binding, and simulated real-time market updates.

## Getting started

Requirements: Node.js 24.15.0 or newer in the 24.x release line (or a compatible
Node.js version listed in `package.json`), and npm. No database, API keys, Docker,
or previous session project is required.

From the extracted project directory:

```bash
node -v
npm ci --include=dev
npm start
```

Open http://localhost:4200. Stop the development server with Ctrl+C.

If you previously used Node.js 24.14.0, update Node before running Angular.
Use the local Angular CLI installed with the project; a global installation is
not required.

## Exercise requirements

| Requirement | Implementation |
| --- | --- |
| Initialize the component | `StockWatchlistComponent.ngOnInit()` starts the quote subscription. |
| Display stock data | Interpolation displays each symbol, company name, price, change and volume. |
| Update prices every three seconds | RxJS `interval(3000)` emits updates while the feed is running. |
| Add and remove stocks | Event bindings call `addStock()` and `removeStock()`; duplicates are prevented. |
| Search | `[(ngModel)]` binds search fields to component state, filtering by company or symbol. |
| Dynamic styling | Class and style bindings distinguish positive, negative and unchanged prices. |
| Resource cleanup | `ngOnDestroy()` calls `stopPriceUpdates()`, which unsubscribes from the interval. |

### Data binding examples

All four types are present in the watchlist template.

```html
<!-- 1. Interpolation: display component data -->
<strong>{{ stock.symbol }}</strong>

<!-- 2. Property binding: style based on the current quote -->
<div [class.positive]="getTrend(stock) === 'positive'"></div>
<li [style.border-left-color]="getTrendColor(stock)"></li>

<!-- 3. Event binding: react to a click -->
<button (click)="removeStock(stock.symbol)">Remove</button>

<!-- 4. Two-way binding: keep input and component state in sync -->
<input [(ngModel)]="searchTerm">
```

`FormsModule` enables two-way binding with `ngModel`. Search results are derived
from the latest quote state so filters remain active during price updates.

### Lifecycle and subscription management

```typescript
ngOnInit(): void {
  this.startPriceUpdates();
}

startPriceUpdates(): void {
  if (this.isRunning) return;
  this.updateSubscription = interval(QUOTE_INTERVAL_MS)
    .subscribe(() => this.updatePrices());
}

stopPriceUpdates(): void {
  this.updateSubscription?.unsubscribe();
  this.updateSubscription = undefined;
}

ngOnDestroy(): void {
  this.stopPriceUpdates();
}
```

`QUOTE_INTERVAL_MS` is 3000 milliseconds. The guard prevents duplicate timers.
The root component conditionally renders the watchlist, so **Close watchlist**
actually destroys the child instead of merely hiding it. Reopening constructs a
new watchlist with fresh sample data and a new subscription. Pausing also
unsubscribes, while resuming starts just one subscription.

### Sample data and calculation

The app starts with AAPL, GOOGL, MSFT and TSLA, and offers AMZN, NVDA, META and JPM
in the catalog. The eight fixtures are stored in `stock-quote.ts`.

For example, AAPL starts at $155.25, with a previous price of $152.75, a change of
+$2.50 (+1.64%), and a volume of 50,000,000. Each tick updates the catalog and
watchlist quotes with a simulated price movement between -1% and +1% (rounded
to cents) and a volume movement between -5% and +5% (rounded down to an integer).

```text
Price change = current price - previous price
Percentage change = price change / previous price × 100
```

The comparison is against the immediately previous quote, not the previous
day's close. The first comparison uses the fixture's previous price. Signs and
direction markers supplement the green/red styling.

These are educational sample quotes, not live market data. Watchlist selections
are stored in memory only; refresh, reset or close/reopen restores the original
sample. The app does not place orders, connect to brokerage accounts or persist
a portfolio.

## Manual verification

1. Start the app. Verify four watched stocks and two advancing/two declining
   stocks before the first update.
2. Wait three seconds. Verify the update counter, last quote time and prices
   update. Search for AAPL and confirm the filter remains applied on later ticks.
3. Click **Pause updates** and wait more than three seconds: the update counter
   should remain unchanged. Click **Resume updates** and confirm it advances.
4. Click **Reset sample** to restore the original prices and pause the feed.
5. Search the market catalog for Amazon, add AMZN and confirm the watched-stock
   count increases and AMZN disappears from the available catalog. Remove it to
   return it to the catalog.
6. Search for a nonexistent symbol and verify the empty state. Clear the search.
7. Click **Close watchlist**, wait, then open it again. Verify the original four
   stocks return and a new feed starts.
8. Use Tab and Shift+Tab to reach the search fields and buttons, and Enter to
   activate a button. Verify the focus indicator is visible.
9. Test the layout at mobile (390px), tablet (768px), and desktop (1440px).

## Automated testing

```bash
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

- Angular template and TypeScript compilation: `npm run typecheck`.
- Production compilation: `npm run build`.
- Unit/component tests: Vitest through the Angular CLI, with controlled timers to
  check update timing, cleanup, calculations, filtering, and add/remove logic.
- Browser tests: Playwright checks functional interactions, keyboard navigation,
  component destruction/reinitialization, and three responsive viewport sizes.
  Playwright launches its own development server on port 4201; it does not need
  the regular development server on port 4200 to be started manually.

To watch the browser tests on screen:

```bash
npm run test:e2e -- --headed
```

To debug a specific test interactively:

```bash
npx playwright test --debug
```

See `verification.txt` for the recorded verification results. Browser checks
are not a complete accessibility audit or a substitute for testing with users.

## Project structure

```text
session-19/
├── src/
│   ├── app/
│   │   ├── app.component.ts
│   │   ├── app.component.html
│   │   ├── app.component.css
│   │   ├── app.component.spec.ts
│   │   ├── components/stock-watchlist/
│   │   │   ├── stock-watchlist.component.ts
│   │   │   ├── stock-watchlist.component.html
│   │   │   ├── stock-watchlist.component.css
│   │   │   └── stock-watchlist.component.spec.ts
│   │   └── models/
│   │       ├── stock-quote.ts
│   │       └── stock-quote.spec.ts
│   └── styles.css
├── tests/watchlist.spec.ts
├── angular.json
├── playwright.config.ts
├── package.json
├── package-lock.json
├── README.md
└── verification.txt
```

## Key takeaways

- Lifecycle hooks make component initialization and resource cleanup predictable.
- Interpolation displays values; property binding configures elements; event
  binding handles interactions; two-way binding synchronizes input and state.
- Long-lived subscriptions must be disposed of when the component is destroyed.
- Keeping filtering derived from current data prevents stale search results.
- Controlled timers help make tests for periodic updates deterministic.

## GitHub submission

From the root of the existing course repository, after extracting and testing:

```bash
cd ~/lit-2026
git status
git add session-19/
git --no-pager diff --cached --stat
git diff --cached --check
git commit -m "Complete Session 19 stock watchlist exercise"
git push
```

Review the staged files before committing. The included `.gitignore` excludes
dependencies, build output, Angular cache, and generated Playwright results.
