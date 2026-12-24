import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TradingDashboardComponent } from './trading-dashboard.component';

describe('TradingDashboardComponent — Exercise 18.3', () => {
  let dashboard: TradingDashboardComponent;

  beforeEach(() => {
    vi.useFakeTimers();
    dashboard = new TradingDashboardComponent();
  });

  afterEach(() => {
    dashboard.ngOnDestroy();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('starts with the original portfolio and handles zero invested cost', () => {
    expect(dashboard.getTotalPortfolioValue()).toBe(236310);
    expect(dashboard.getTotalInvestment()).toBe(231500);
    expect(dashboard.getTotalProfitLoss()).toBe(4810);
    dashboard.stocks = [];
    expect(dashboard.getTotalPortfolioValue()).toBe(0);
    expect(dashboard.getTotalProfitLossPercent()).toBe(0);
  });

  it('starts the stream on init and updates after exactly three seconds', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    dashboard.ngOnInit();
    expect(dashboard.isRunning).toBe(true);
    vi.advanceTimersByTime(2999);
    expect(dashboard.updateCount).toBe(0);
    vi.advanceTimersByTime(1);
    expect(dashboard.updateCount).toBe(1);
    expect(dashboard.stocks[0].currentPrice).toBe(158.29);
    expect(dashboard.getTotalInvestment()).toBe(231500);
    expect(dashboard.getTotalPortfolioValue()).toBeGreaterThan(236310);
    expect(dashboard.lastUpdated).toBeInstanceOf(Date);
  });

  it('keeps simulated price and volume updates within the expected bounds', () => {
    const oldStocks = dashboard.stocks;
    vi.spyOn(Math, 'random').mockReturnValue(0);
    dashboard.updatePrices();

    dashboard.stocks.forEach((stock, i) => {
      const old = oldStocks[i];
      expect(stock.currentPrice).toBeGreaterThanOrEqual(old.currentPrice * 0.98 - 0.01);
      expect(stock.currentPrice).toBeLessThanOrEqual(old.currentPrice * 1.02 + 0.01);
      expect(stock.volume).toBeGreaterThanOrEqual(Math.floor(old.volume * 0.95) - 1);
      expect(stock.volume).toBeLessThanOrEqual(Math.floor(old.volume * 1.05));
      expect(stock.previousClose).toBe(old.previousClose);
      expect(stock.purchasePrice).toBe(old.purchasePrice);
      expect(stock.shares).toBe(old.shares);
    });
  });

  it('does not start duplicate timers', () => {
    dashboard.startPriceUpdates();
    dashboard.startPriceUpdates();
    vi.advanceTimersByTime(3000);
    expect(dashboard.updateCount).toBe(1);
  });

  it('pauses and resumes the asynchronous feed', () => {
    dashboard.ngOnInit();
    dashboard.togglePriceUpdates();
    expect(dashboard.isRunning).toBe(false);
    vi.advanceTimersByTime(6000);
    expect(dashboard.updateCount).toBe(0);
    dashboard.togglePriceUpdates();
    vi.advanceTimersByTime(3000);
    expect(dashboard.isRunning).toBe(true);
    expect(dashboard.updateCount).toBe(1);
  });

  it('keeps selected position details synchronized with changing quotes', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    dashboard.selectStock('AAPL');
    expect(dashboard.selectedStock?.currentPrice).toBe(155.25);
    dashboard.updatePrices();
    expect(dashboard.selectedStock?.currentPrice).toBe(158.29);
    expect(dashboard.selectedStock?.symbol).toBe('AAPL');
    expect(dashboard.getStockProfitLoss(dashboard.selectedStock!)).toBe(829);
    dashboard.clearSelection();
    expect(dashboard.selectedStock).toBeNull();
  });

  it('uses original cost for position performance rather than previous close', () => {
    const apple = dashboard.stocks[0];
    expect(dashboard.getStockCost(apple)).toBe(15000);
    expect(dashboard.getStockValue(apple)).toBe(15525);
    expect(dashboard.getStockProfitLoss(apple)).toBe(525);
    expect(dashboard.getStockProfitLossPercent(apple)).toBeCloseTo(3.5, 8);
  });

  it('reset restores a paused original portfolio and clears selection', () => {
    dashboard.selectStock('AAPL');
    dashboard.ngOnInit();
    vi.advanceTimersByTime(3000);
    dashboard.resetDashboard();
    vi.advanceTimersByTime(6000);
    expect(dashboard.getTotalPortfolioValue()).toBe(236310);
    expect(dashboard.updateCount).toBe(0);
    expect(dashboard.lastUpdated).toBeNull();
    expect(dashboard.selectedStock).toBeNull();
    expect(dashboard.isRunning).toBe(false);
  });

  it('cleans up the interval on component destroy', () => {
    dashboard.ngOnInit();
    vi.advanceTimersByTime(3000);
    dashboard.ngOnDestroy();
    vi.advanceTimersByTime(12000);
    expect(dashboard.updateCount).toBe(1);
    expect(dashboard.isRunning).toBe(false);
  });
});
