import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TradingCalculator } from '../src/exercise-17.1.js';
import { TypeScriptTradingCalculator } from '../dist/exercise-17.2.js';

for (const Calculator of [TradingCalculator, TypeScriptTradingCalculator]) {
    test(Calculator.name + ': buys, sells and calculates portfolio value', () => {
        const calculator = new Calculator(20_000);
        const first = calculator.executeTrade('aapl', 10, 150);
        const second = calculator.executeTrade('GOOGL', 5, 2800);
        const third = calculator.executeTrade('AAPL', 5, 160, 'sell');

        assert.equal(first.symbol, 'AAPL');
        assert.equal(new Set([first.id, second.id, third.id]).size, 3);
        assert.equal(third.quantity, -5);
        assert.deepEqual(calculator.getPortfolioSummary({ AAPL: 155, GOOGL: 2850 }), {
            balance: 5300,
            holdings: {
                AAPL: { quantity: 5, currentPrice: 155, value: 775 },
                GOOGL: { quantity: 5, currentPrice: 2850, value: 14250 }
            },
            totalValue: 20325,
            totalTrades: 3
        });
        assert.equal(calculator.calculatePortfolioValue({ AAPL: 155, GOOGL: 2850 }), 20325);
    });

    test(Calculator.name + ': insufficient funds and shares leave state unchanged', () => {
        const calculator = new Calculator(100);
        assert.throws(() => calculator.executeTrade('AAPL', 10, 150), /Insufficient balance/);
        assert.throws(() => calculator.executeTrade('AAPL', 1, 150, 'sell'), /Insufficient shares/);
        assert.deepEqual(calculator.getPortfolioSummary({}), {
            balance: 100, holdings: {}, totalValue: 100, totalTrades: 0
        });
    });

    test(Calculator.name + ': invalid inputs are rejected', () => {
        const calculator = new Calculator(100);
        assert.throws(() => new Calculator(-1), /Initial balance/);
        assert.throws(() => calculator.executeTrade('', 1, 10), /Symbol/);
        assert.throws(() => calculator.executeTrade('AAPL', -1, 10), /Quantity/);
        assert.throws(() => calculator.executeTrade('AAPL', 1.5, 10), /Quantity/);
        assert.throws(() => calculator.executeTrade('AAPL', 1, NaN), /Price/);
        assert.throws(() => calculator.executeTrade('AAPL', 1, 10, 'hold'), /Trade type/);
        calculator.executeTrade('AAPL', 1, 10);
        assert.throws(() => calculator.calculatePortfolioValue({}), /market price for AAPL/);
    });

    test(Calculator.name + ': a fully sold holding is removed', () => {
        const calculator = new Calculator(500);
        calculator.executeTrade('AAPL', 2, 100);
        calculator.executeTrade('AAPL', 2, 105, 'sell');
        assert.deepEqual(calculator.getPortfolioSummary({}), {
            balance: 510, holdings: {}, totalValue: 510, totalTrades: 2
        });
    });
}
