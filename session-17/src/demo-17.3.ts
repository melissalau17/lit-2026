import { AdvancedTradingPlatform } from './exercise-17.3.ts';

async function runTradingExample(): Promise<void> {
    // A deterministic sequence makes the educational demo reproducible.
    let limitOrderReady = false;
    const platform = new AdvancedTradingPlatform(100_000, {
        priceIntervalMs: 500,
        executionDelayMs: 25,
        priceSource: () => limitOrderReady ? 155 : 150
    });

    console.log('=== Exercise 17.3: Async Trading Platform (simulated) ===');
    const unsubscribe = platform.subscribeToPrice('AAPL', quote => {
        console.log(quote.symbol + ' price update: $' + quote.price.toFixed(2));
    });

    try {
        const market = await platform.placeOrder('AAPL', 100, 'market', 'buy');
        console.log('Market buy:', market.status, 'at $' + market.executionPrice);

        const limit = await platform.placeOrder('AAPL', 50, 'limit', 'sell', 155);
        console.log('Limit sell:', limit.status, '(target $155)');

        const pending = await platform.placeOrder('AAPL', 10, 'limit', 'buy', 90);
        platform.cancelOrder(pending.id);
        console.log('Additional order:', platform.getOrder(pending.id)?.status);

        limitOrderReady = true;

        // Wait for the simulated price stream to trigger the limit sell, with a timeout.
        const deadline = Date.now() + 3000;
        while (platform.getOrder(limit.id)?.status === 'pending' && Date.now() < deadline) {
            await new Promise<void>(resolve => setTimeout(resolve, 20));
        }
        const final = platform.getOrder(limit.id);
        if (final?.status !== 'filled') throw new Error('Expected the simulated limit order to fill');
        console.log('Limit sell:', final.status, 'at $' + final.executionPrice);

        const performance = await platform.getPortfolioPerformance();
        console.table(performance.positions);
        console.log('Cash balance: $' + performance.balance.toFixed(2));
        console.log('Positions value: $' + performance.positionsValue.toFixed(2));
        console.log('Portfolio value: $' + performance.totalValue.toFixed(2));
        console.log('Unrealized P/L: $' + performance.totalPnL.toFixed(2));
    } finally {
        unsubscribe();
        platform.dispose();
        console.log('Price stream stopped.');
    }
}

await runTradingExample();
