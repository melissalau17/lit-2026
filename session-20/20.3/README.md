# Exercise 20.3 — Trading Order Form

Independent Angular project for Session 20. The exercise does not depend on
either of the other projects or a backend.

## Run

Use Node.js 24.15.0 or a newer 24.x version (see `package.json` for other
compatible versions).

```bash
cd ~/lit-2026/session-20/20.3
npm ci --include=dev
npm start
```

Open http://localhost:4203. Stop the server with Ctrl+C.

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
- Invalid forms and closed-market forms cannot record orders. Use the header market-status toggle to open or close the sample market.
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

## Manual checks

1. Select AAPL and quantity 2, then check the Market estimate ($310.50).
2. Change to Limit and verify that the limit-price field appears and the
   Stop field is absent. Enter 150 and verify $300.00.
3. Change to Stop, enter 160 and verify $320.00.
4. Enter an invalid quantity/price, then correct it; submission should only
   be enabled for valid values.
5. Switch template syntax with populated form fields and verify the preview
   remains equivalent.
6. Close the market, verify submission is disabled, then reopen it.
7. Record a simulated order and check the local confirmation.

## Automated verification

```bash
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Playwright launches its own development server on port 4303. You can
leave the regular development server running on port 4203 or stop it.
To inspect tests in a visible browser:

```bash
npx playwright test tests/order-form.spec.ts --headed
```

See `verification.txt` for verified test results.

## Limitations

All data and actions are simulated. The project does not send real orders,
persist data or connect to an external trading service.
