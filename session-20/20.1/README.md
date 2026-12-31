# Exercise 20.1 — Portfolio Dashboard

Independent Angular project for Session 20. The exercise does not depend on
either of the other projects or a backend.

## Run

Use Node.js 24.15.0 or a newer 24.x version (see `package.json` for other
compatible versions).

```bash
cd ~/lit-2026/session-20/20.1
npm ci --include=dev
npm start
```

Open http://localhost:4201. Stop the server with Ctrl+C.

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
- Buy/Sell buttons display a local simulated action notice through an event emitter; no order or other project is opened.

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

## Manual checks

1. Confirm the five positions and summary figures above.
2. Choose Technology and Profitable only: AAPL and MSFT should remain.
3. Search Microsoft, then clear the filters. Total portfolio value stays fixed.
4. Click Buy or Sell to see the local simulated action notice.
5. Close and reopen the market; the action buttons disappear/reappear.
6. Inspect positions at mobile, tablet and desktop sizes.

## Automated verification

```bash
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Playwright launches its own development server on port 4301. You can
leave the regular development server running on port 4201 or stop it.
To inspect tests in a visible browser:

```bash
npx playwright test tests/portfolio.spec.ts --headed
```

See `verification.txt` for verified test results.

## Limitations

All data and actions are simulated. The project does not send real orders,
persist data or connect to an external trading service.
