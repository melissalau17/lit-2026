export interface StockPosition {
  readonly symbol: string;
  readonly name: string;
  readonly shares: number;
  readonly avgCost: number;
  readonly currentPrice: number;
  readonly sector: string;
}

export const SAMPLE_POSITIONS: readonly StockPosition[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', shares: 150, avgCost: 145.50, currentPrice: 155.25, sector: 'Technology' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', shares: 50, avgCost: 2900, currentPrice: 2850, sector: 'Technology' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', shares: 200, avgCost: 300, currentPrice: 310.50, sector: 'Technology' },
  { symbol: 'JPM', name: 'JPMorgan Chase', shares: 75, avgCost: 145, currentPrice: 150.75, sector: 'Finance' },
  { symbol: 'JNJ', name: 'Johnson & Johnson', shares: 100, avgCost: 165, currentPrice: 162.50, sector: 'Healthcare' }
];

export const SECTORS = ['Technology', 'Finance', 'Healthcare', 'Energy'] as const;

export type OrderSide = 'Buy' | 'Sell';
export type OrderType = 'Market' | 'Limit' | 'Stop';
export type OrderPrefill = { symbol: string; side: OrderSide };

export function value(position: StockPosition): number {
  return Math.round(position.shares * position.currentPrice * 100) / 100;
}
export function cost(position: StockPosition): number {
  return Math.round(position.shares * position.avgCost * 100) / 100;
}
export function profitLoss(position: StockPosition): number {
  return Math.round((value(position) - cost(position)) * 100) / 100;
}
export function profitLossPercent(position: StockPosition): number {
  return cost(position) > 0 ? profitLoss(position) / cost(position) * 100 : 0;
}
export function trend(amount: number): 'positive' | 'negative' | 'neutral' {
  return amount > 0 ? 'positive' : amount < 0 ? 'negative' : 'neutral';
}
