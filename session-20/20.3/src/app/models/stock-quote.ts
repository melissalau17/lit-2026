// Educational fixtures; these prices and volumes do not come from a market feed.
export interface StockQuote {
  readonly symbol: string;
  readonly companyName: string;
  readonly price: number;
  readonly previousPrice: number;
  readonly volume: number;
}

const SAMPLE_QUOTES: readonly StockQuote[] = [
  { symbol: 'AAPL', companyName: 'Apple Inc.', price: 155.25, previousPrice: 152.75, volume: 50_000_000 },
  { symbol: 'GOOGL', companyName: 'Alphabet Inc.', price: 2850, previousPrice: 2875, volume: 1_500_000 },
  { symbol: 'MSFT', companyName: 'Microsoft Corporation', price: 310.50, previousPrice: 300, volume: 25_000_000 },
  { symbol: 'TSLA', companyName: 'Tesla Inc.', price: 725, previousPrice: 740.25, volume: 35_000_000 },
  { symbol: 'AMZN', companyName: 'Amazon.com, Inc.', price: 3200, previousPrice: 3150, volume: 3_000_000 },
  { symbol: 'NVDA', companyName: 'NVIDIA Corporation', price: 125.60, previousPrice: 127.10, volume: 48_000_000 },
  { symbol: 'META', companyName: 'Meta Platforms, Inc.', price: 480, previousPrice: 478.50, volume: 18_000_000 },
  { symbol: 'JPM', companyName: 'JPMorgan Chase & Co.', price: 219.20, previousPrice: 219.20, volume: 9_000_000 },
];

export const DEFAULT_WATCHLIST = ['AAPL', 'GOOGL', 'MSFT', 'TSLA'] as const;
export const QUOTE_INTERVAL_MS = 3000;

export function initialQuotes(): StockQuote[] {
  return SAMPLE_QUOTES.map(stock => ({ ...stock }));
}

export const roundMoney = (value: number): number => Math.round(value * 100) / 100;

export function quoteChange(stock: StockQuote): number {
  return roundMoney(stock.price - stock.previousPrice);
}

export function quoteChangePercent(stock: StockQuote): number {
  return stock.previousPrice > 0 ? quoteChange(stock) / stock.previousPrice * 100 : 0;
}

export function quoteTrend(stock: StockQuote): 'positive' | 'negative' | 'neutral' {
  const movement = quoteChange(stock);
  return movement > 0 ? 'positive' : movement < 0 ? 'negative' : 'neutral';
}

export function matchesQuote(stock: StockQuote, query: string): boolean {
  const term = query.trim().toLowerCase();
  return stock.symbol.toLowerCase().includes(term) || stock.companyName.toLowerCase().includes(term);
}

export function nextQuote(stock: StockQuote, random: () => number = Math.random): StockQuote {
  // Match the course: sample market moves of ±1% per tick.
  const movement = (random() - 0.5) * 0.02;
  const volumeMovement = (random() - 0.5) * 0.10;
  return {
    ...stock,
    previousPrice: stock.price,
    price: Math.max(0.01, roundMoney(stock.price * (1 + movement))),
    volume: Math.max(0, Math.floor(stock.volume * (1 + volumeMovement)))
  };
}
