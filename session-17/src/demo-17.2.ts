import { TypeScriptTradingCalculator } from './exercise-17.2.ts';
import type { PortfolioSummary } from './exercise-17.2.ts';

const calculator = new TypeScriptTradingCalculator(20_000);
calculator.executeTrade('AAPL', 10, 150, 'buy');
calculator.executeTrade('GOOGL', 5, 2800, 'buy');
calculator.executeTrade('AAPL', 5, 160, 'sell');

const summary: PortfolioSummary = calculator.getPortfolioSummary({ AAPL: 155, GOOGL: 2850 });
console.log('=== Exercise 17.2: TypeScript Trading System ===');
console.table(summary.holdings);
console.log('Cash balance: $' + summary.balance.toFixed(2));
console.log('Portfolio value: $' + summary.totalValue.toFixed(2));
console.log('Total trades:', summary.totalTrades);
