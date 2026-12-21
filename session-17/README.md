# Session 17 — Modern JavaScript and TypeScript Trading Exercises

Solutions for Exercises 17.1, 17.2 and 17.3. This standalone Node.js project uses simulated trades and prices; it does not connect to a trading account or require API keys.

## Setup

Requirements: Node.js 20 or later, npm, and an internet connection for the initial TypeScript dependency installation.

```bash
npm ci
npm run typecheck
npm run exercise:17.1
npm run exercise:17.2
npm run exercise:17.3
npm test
```

Open the project folder in VS Code if you want to inspect or change the source. TypeScript compiles to `dist/`; the npm scripts build it automatically where needed. Run `npm run build` to compile separately.

## Exercise 17.1 — Trading Calculator with Modern JavaScript

Implementation: `src/exercise-17.1.js`. Demo: `src/demo-17.1.js`.

The `TradingCalculator` class encapsulates cash, trade history and holdings. It uses a `Map` for the portfolio, default parameters, destructuring, template-friendly reporting, and validation before mutating the state.

**Discovery question:** How can classes organize trading logic and maintain state?

A class puts a portfolio's state and operations together in a single object. Each new instance has its own cash and holdings. Its methods define how buy and sell transactions change that state, and the summary computes portfolio value from current prices.

The original example starts with $10,000, but the first two buys cost $15,500. This solution uses $20,000 so that all three transactions can demonstrate the intended behavior.

| Transaction | Cash after trade |
|---|---:|
| Initial balance | $20,000 |
| Buy 10 AAPL @ $150 | $18,500 |
| Buy 5 GOOGL @ $2,800 | $4,500 |
| Sell 5 AAPL @ $160 | $5,300 |

Expected final holdings: 5 AAPL at $155 = $775; 5 GOOGL at $2,850 = $14,250. Total portfolio value, including cash: **$20,325**, after three trades.

The calculator rejects insufficient funds, overselling, invalid trade sides, non-positive or fractional quantities, invalid prices and missing market prices for held securities.

## Exercise 17.2 — TypeScript Trading System

Implementation: `src/exercise-17.2.ts`. Demo: `src/demo-17.2.ts`.

The typed calculator preserves the logic and results from Exercise 17.1 while introducing interfaces (`Trade`, `PortfolioHolding`, `PortfolioSummary`), typed parameters and returns, union types, generics, and private fields.

**Discovery question:** How does TypeScript catch errors before runtime?

The compiler checks values against declared types. For example, the side must be `'buy' | 'sell'`, not `'hold'`, and quantities and prices must be numbers, not strings. Private fields cannot be accessed from other TypeScript classes or functions. These checks happen during compilation. Runtime checks remain necessary for incorrect values that satisfy a type, such as negative quantities or `NaN`.

`src/type-check-examples.ts` uses `@ts-expect-error` to verify that invalid argument types and private field access are rejected during compilation. The examples are not called at runtime.

Expected values match Exercise 17.1. Strict mode and additional checks are enabled in `tsconfig.json`.

## Exercise 17.3 — Advanced Trading Platform with Async Operations

Implementation: `src/exercise-17.3.ts`. Demo: `src/demo-17.3.ts`.

The `AdvancedTradingPlatform` class handles simulated market and limit orders, price subscriptions, asynchronous execution, cancellations, weighted average cost and open-position P/L. A generated quote stream runs while at least one subscriber remains. The demo injects a repeatable price sequence ($150, then $155) rather than relying on random movement.

**Discovery question:** How can a platform manage price updates and concurrent trades?

Price updates are published to subscribers via callbacks and trigger checks of eligible limit orders. Orders are processed as promises with simulated latency. An in-flight set prevents two updates from executing the same order. Execution rechecks cancellation, price conditions, cash and holdings after the delay; settlement then happens without another asynchronous yield. Unsubscribing from the last subscription stops its timer.

Expected demo:

| Step | Result |
|---|---|
| Subscribe to AAPL price | $150 quote |
| Market buy 100 AAPL | Filled @ $150 |
| Limit sell 50 AAPL @ $155 | Pending |
| Cancel an additional limit buy | Cancelled |
| Price reaches $155 | Limit sell filled |
| Remaining shares | 50 |
| Cash balance | $92,750 |
| Positions value | $7,750 |
| Total portfolio value | $100,500 |
| Unrealized P/L on open position | $250 |

The sale also realizes $250 profit; the demo's `totalPnL` field follows the exercise and measures unrealized P/L only, rather than cumulative realized profit. Use `getOrder(orderId)` to retrieve an updated order status; order results are returned as copies.

## Verification

`npm run typecheck` checks strict TypeScript types (including the expected-error examples). `npm test` compiles the TypeScript modules and runs the Node.js test runner.

The 18 automated tests cover both calculators and the async platform, including successful buy/sell, trade history, portfolio values, error handling, position removal, weighted average cost, limit-price checks, order rejection, concurrent cash/share checks, duplicate-fill prevention, cancellation and price subscriptions.

Verified with Node.js 24.24.0 and TypeScript 5.8.3: 18 passing tests, zero failures. The application is intended for Node.js 20+, but this delivery was tested on Node.js 24 only.

## Scope and limitations

- This is an educational simulator with no real stock market connection, order book, authentication, fees, tax, settlement or persistence.
- Only whole shares and long positions are supported; pending limits do not reserve cash/shares. Available funds and holdings are checked at execution time.
- Currency calculations use JavaScript numbers rounded to cents. For production finance, use a suitable exact decimal or integer-minor-unit representation and validated monetary bounds.
- Missing market prices cause explicit errors in the calculators instead of silently treating holdings as worthless.
- The simulated feed normally stops when its last subscriber unsubscribes. Pending limit orders may be checked again when another quote is published. Call `dispose()` to stop streams and cancel remaining pending orders.
