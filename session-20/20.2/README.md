# Exercise 20.2 — Stock Watchlist

Independent Angular project for Session 20. The exercise does not depend on
either of the other projects or a backend.

## Run

Use Node.js 24.15.0 or a newer 24.x version (see `package.json` for other
compatible versions).

```bash
cd ~/lit-2026/session-20/20.2
npm ci --include=dev
npm start
```

Open http://localhost:4202. Stop the server with Ctrl+C.

## Activity 2 — Stock Watchlist Component

File: `src/app/components/stock-watchlist/stock-watchlist.component.ts`
and its HTML/CSS files.

- Add/remove stocks using the market catalog. Duplicate and unknown symbols are
  rejected.
- Search by symbol/company and sort by added order, symbol A–Z, price,
  percentage change or volume.
- Price and volume simulation every three seconds using RxJS `interval`.
  Pause and Resume control the subscription; closing the watchlist with the header button calls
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
±1% per tick and volume by approximately ±5%. Prices are local to this watchlist and are independent of the other exercises.

## Manual checks

1. Add AMZN, change sort order, and remove AMZN.
2. Search by company or symbol. Test an empty result and clear it.
3. Switch Traditional/Modern without losing the current filter or sorting.
4. Wait three seconds, pause the feed, and resume it.
5. Close the watchlist; reopen it and confirm a fresh four-stock sample.
6. Tab through the catalog search, clear button and Add button.

## Automated verification

```bash
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Playwright launches its own development server on port 4302. You can
leave the regular development server running on port 4202 or stop it.
To inspect tests in a visible browser:

```bash
npx playwright test tests/watchlist.spec.ts --headed
```

See `verification.txt` for verified test results.

## Limitations

All data and actions are simulated. The project does not send real orders,
persist data or connect to an external trading service.
