// Sample quotes are fictional course data, not real-time market quotes.
export interface StockQuote {
  readonly symbol: string;
  readonly companyName: string;
  readonly currentPrice: number;
  readonly previousClose: number;
  readonly volume: number;
}

export interface StockHolding extends StockQuote {
  readonly shares: number;
  readonly purchasePrice: number;
}

export const MARKET_QUOTES: readonly StockQuote[] = [
  { symbol: 'AAPL', companyName: 'Apple Inc.', currentPrice: 155.25, previousClose: 153.70, volume: 50_000_000 },
  { symbol: 'GOOGL', companyName: 'Alphabet Inc.', currentPrice: 2850, previousClose: 2821.00, volume: 1_500_000 },
  { symbol: 'MSFT', companyName: 'Microsoft Corporation', currentPrice: 310.50, previousClose: 307.40, volume: 25_000_000 },
  { symbol: 'TSLA', companyName: 'Tesla Inc.', currentPrice: 215.80, previousClose: 220.20, volume: 75_000_000 },
  { symbol: 'AMZN', companyName: 'Amazon.com, Inc.', currentPrice: 185.20, previousClose: 184.50, volume: 32_000_000 },
  { symbol: 'NVDA', companyName: 'NVIDIA Corporation', currentPrice: 125.60, previousClose: 127.10, volume: 48_000_000 },
];

export function initialHoldings(): StockHolding[] {
  const positions = [
    { symbol: 'AAPL', shares: 100, purchasePrice: 150 },
    { symbol: 'GOOGL', shares: 50, purchasePrice: 2800 },
    { symbol: 'MSFT', shares: 200, purchasePrice: 300 },
    { symbol: 'TSLA', shares: 75, purchasePrice: 220 },
  ];
  return positions.map(position => {
    const quote = MARKET_QUOTES.find(stock => stock.symbol === position.symbol);
    if (!quote) throw new Error('Missing sample quote for ' + position.symbol);
    return { ...quote, ...position };
  });
}

export function priceChange(stock: StockQuote): number {
  return roundMoney(stock.currentPrice - stock.previousClose);
}

// Day change uses previous close; portfolio P/L uses purchase price.
export function priceChangePercent(stock: StockQuote): number {
  return stock.previousClose > 0 ? priceChange(stock) / stock.previousClose * 100 : 0;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function holdingValue(stock: StockHolding): number {
  return roundMoney(stock.shares * stock.currentPrice);
}

export function holdingCost(stock: StockHolding): number {
  return roundMoney(stock.shares * stock.purchasePrice);
}

export function holdingProfitLoss(stock: StockHolding): number {
  return roundMoney(holdingValue(stock) - holdingCost(stock));
}

export function portfolioTotals(stocks: readonly StockHolding[]) {
  const totalValue = roundMoney(stocks.reduce((sum, stock) => sum + holdingValue(stock), 0));
  const totalInvestment = roundMoney(stocks.reduce((sum, stock) => sum + holdingCost(stock), 0));
  const profitLoss = roundMoney(totalValue - totalInvestment);
  return {
    totalValue,
    totalInvestment,
    profitLoss,
    profitLossPercent: totalInvestment > 0 ? profitLoss / totalInvestment * 100 : 0
  };
}
