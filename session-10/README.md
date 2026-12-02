# MarketWatch — Trading Dashboard

A vanilla HTML, CSS and JavaScript educational dashboard. No dependencies or API key required. Quotes are simulated, not live market data. Each quote varies around a fixed illustrative reference price; changes are relative to that reference, not an actual previous market close.

## Run locally

1. Extract the project ZIP.
2. Open a terminal in `trading-dashboard`.
3. Run `python -m http.server 8000` (Python 3 required; alternatively use VS Code Live Server).
4. Open http://localhost:8000 in a browser. Stop the server with Ctrl+C.

Opening index.html directly also works in many browsers, but localStorage behavior on file:// URLs varies. A local HTTP server is recommended for reliable persistence.

## Files

- `index.html`: semantic page structure and watchlist controls.
- `styles/dashboard.css`: responsive layout and styling.
- `js/api.js`: asynchronous mock price API with delayed Promise resolution/rejection.
- `js/app.js`: dashboard class, DOM events, localStorage, rendering, parallel refreshes and 30-second timer.

## Try it

- Add AAPL, GOOGL, MSFT, TSLA or AMZN (lowercase is accepted).
- Add an unknown ticker to see error handling; add the same ticker twice to see duplicate prevention.
- Refresh immediately or wait 30 seconds; prices fluctuate independently around the demo reference.
- Remove a stock and reload to confirm that the watchlist persists.
- To test partial refresh failure, use browser DevTools to remove a symbol from `mockPrices` after adding that symbol, then refresh. Other quotes still update; the failed quote remains visible with its original timestamp. Reload to restore the mock API.

## How it works

`DOMContentLoaded` creates the dashboard. It loads saved data with `JSON.parse`, renders it, attaches event listeners, fetches quotes and starts the interval. `fetchStockPrice` returns a Promise, simulating network latency using `setTimeout`. `Promise.allSettled` collects concurrent requests and handles partial failures. `JSON.stringify` serializes the array to localStorage. `textContent` inserts dynamic data safely into cards.

## Limitations

- No real-time financial API, order execution, portfolio holdings or investment advice.
- Watchlist storage is browser/origin-specific; clearing site data removes it.
- A production API requires a provider, response normalization, handling rate limits, authentication, and potentially a backend proxy to avoid exposing secret keys. This project does not include those services.
