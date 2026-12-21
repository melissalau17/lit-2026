import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AdvancedTradingPlatform } from '../dist/exercise-17.3.js';

const makePlatform = (balance = 10_000) =>
    new AdvancedTradingPlatform(balance, { executionDelayMs: 5 });

test('market orders and weighted average cost', async () => {
    const platform = makePlatform();
    await platform.publishPrice('AAPL', 100);
    assert.equal((await platform.placeOrder('AAPL', 10, 'market', 'buy')).status, 'filled');
    await platform.publishPrice('AAPL', 120);
    await platform.placeOrder('AAPL', 10, 'market', 'buy');
    await platform.publishPrice('AAPL', 130);
    await platform.placeOrder('AAPL', 5, 'market', 'sell');
    const result = await platform.getPortfolioPerformance();
    assert.equal(result.balance, 8450);
    assert.equal(result.positions[0].quantity, 15);
    assert.equal(result.positions[0].averageCost, 110);
    assert.equal(result.positionsValue, 1950);
    assert.equal(result.totalValue, 10400);
    assert.equal(result.totalPnL, 300);
});

test('market order is rejected without quote, funds or shares', async () => {
    const platform = makePlatform(100);
    assert.equal((await platform.placeOrder('AAPL', 1, 'market', 'buy')).rejectionReason, 'No price data');
    await platform.publishPrice('AAPL', 100);
    assert.equal((await platform.placeOrder('AAPL', 2, 'market', 'buy')).rejectionReason, 'Insufficient funds');
    assert.equal((await platform.placeOrder('AAPL', 1, 'market', 'sell')).rejectionReason, 'Insufficient shares');
    assert.equal((await platform.getPortfolioPerformance()).balance, 100);
});

test('buy and sell limit orders wait until their price is reached', async () => {
    const platform = makePlatform();
    await platform.publishPrice('AAPL', 105);
    const buy = await platform.placeOrder('AAPL', 10, 'limit', 'buy', 100);
    assert.equal(buy.status, 'pending');
    await platform.publishPrice('AAPL', 101);
    assert.equal(platform.getOrder(buy.id).status, 'pending');
    await platform.publishPrice('AAPL', 99);
    assert.equal(platform.getOrder(buy.id).executionPrice, 99);

    const sell = await platform.placeOrder('AAPL', 10, 'limit', 'sell', 110);
    assert.equal(sell.status, 'pending');
    await platform.publishPrice('AAPL', 110);
    assert.equal(platform.getOrder(sell.id).status, 'filled');
    const summary = await platform.getPortfolioPerformance();
    assert.equal(summary.balance, 10110);
    assert.equal(summary.positions.length, 0);
});

test('marketable limit order fills immediately', async () => {
    const platform = makePlatform();
    await platform.publishPrice('AAPL', 99);
    const order = await platform.placeOrder('AAPL', 1, 'limit', 'buy', 100);
    assert.equal(order.status, 'filled');
    assert.equal(order.executionPrice, 99);
});

test('concurrent orders cannot overspend cash or oversell shares', async () => {
    const platform = makePlatform(100);
    await platform.publishPrice('AAPL', 100);
    const buys = await Promise.all([
        platform.placeOrder('AAPL', 1, 'market', 'buy'),
        platform.placeOrder('AAPL', 1, 'market', 'buy')
    ]);
    assert.equal(buys.filter(order => order.status === 'filled').length, 1);
    assert.equal(buys.filter(order => order.status === 'rejected').length, 1);
    assert.equal((await platform.getPortfolioPerformance()).balance, 0);

    const sells = await Promise.all([
        platform.placeOrder('AAPL', 1, 'market', 'sell'),
        platform.placeOrder('AAPL', 1, 'market', 'sell')
    ]);
    assert.equal(sells.filter(order => order.status === 'filled').length, 1);
    assert.equal(sells.filter(order => order.status === 'rejected').length, 1);
    const result = await platform.getPortfolioPerformance();
    assert.equal(result.balance, 100);
    assert.equal(result.positions.length, 0);
});

test('overlapping price updates cannot fill the same order twice', async () => {
    const platform = makePlatform(1000);
    const order = await platform.placeOrder('AAPL', 1, 'limit', 'buy', 100);
    await Promise.all([
        platform.publishPrice('AAPL', 99),
        platform.publishPrice('AAPL', 98),
        platform.publishPrice('AAPL', 97)
    ]);
    assert.equal(platform.getOrder(order.id).status, 'filled');
    const result = await platform.getPortfolioPerformance();
    assert.equal(result.balance, 903);
    assert.equal(result.positions[0].quantity, 1);
});

test('limit prices are rechecked after asynchronous delay', async () => {
    const platform = makePlatform();
    const order = await platform.placeOrder('AAPL', 1, 'limit', 'buy', 100);
    await Promise.all([platform.publishPrice('AAPL', 99), platform.publishPrice('AAPL', 101)]);
    assert.equal(platform.getOrder(order.id).status, 'pending');
    await platform.publishPrice('AAPL', 100);
    assert.equal(platform.getOrder(order.id).executionPrice, 100);
});

test('cancelling an executing limit order prevents the fill', async () => {
    const platform = makePlatform(1000);
    const order = await platform.placeOrder('AAPL', 1, 'limit', 'buy', 100);
    const processing = platform.publishPrice('AAPL', 99);
    assert.equal(platform.cancelOrder(order.id), true);
    await processing;
    assert.equal(platform.getOrder(order.id).status, 'cancelled');
    assert.equal(platform.cancelOrder(order.id), false);
    assert.equal((await platform.getPortfolioPerformance()).balance, 1000);
});

test('price subscriptions deliver updates and unsubscribe independently', async () => {
    const platform = new AdvancedTradingPlatform(500, {
        priceSource: () => 120, priceIntervalMs: 60_000
    });
    let count = 0;
    const callback = () => { count++; };
    const first = platform.subscribeToPrice('AAPL', callback);
    const second = platform.subscribeToPrice('AAPL', callback);
    try {
        assert.equal(count, 1); // Initial immediate tick.
        await platform.publishPrice('AAPL', 121);
        assert.equal(count, 3);
        first();
        await platform.publishPrice('AAPL', 122);
        assert.equal(count, 4);
        second();
        await platform.publishPrice('AAPL', 123);
        assert.equal(count, 4);
    } finally {
        platform.dispose();
    }
});

test('invalid asynchronous order inputs are rejected', async () => {
    const platform = makePlatform();
    await assert.rejects(platform.placeOrder('AAPL', 0, 'market', 'buy'), /Quantity/);
    await assert.rejects(platform.placeOrder('AAPL', 1, 'limit', 'buy'), /Limit price/);
    await assert.rejects(platform.placeOrder('AAPL', 1, 'limit', 'sell', -5), /Limit price/);
    await assert.rejects(platform.publishPrice('AAPL', NaN), /Invalid stock price/);
});
