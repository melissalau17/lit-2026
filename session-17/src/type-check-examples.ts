import type { TypeScriptTradingCalculator } from './exercise-17.2.ts';

// Compile-time examples only. Do not invoke this function.
// Each directive verifies that the compiler rejects the following line.
export function demonstrateTypeSafety(calculator: TypeScriptTradingCalculator): void {
    // @ts-expect-error Quantity must be a number, not a string.
    calculator.executeTrade('AAPL', '10', 150, 'buy');

    // @ts-expect-error Only 'buy' and 'sell' are allowed.
    calculator.executeTrade('AAPL', 10, 150, 'hold');

    // @ts-expect-error Price must be a number.
    calculator.executeTrade('AAPL', 10, '150', 'buy');

    // @ts-expect-error Balance is private.
    calculator.balance = 1_000_000;
}
