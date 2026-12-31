import { describe, expect, it, vi } from 'vitest';
import { PortfolioDashboardComponent } from './portfolio-dashboard.component';

describe('PortfolioDashboardComponent', () => {
  it('uses the course sample and computes total value, cost and P&L', () => {
    const dashboard = new PortfolioDashboardComponent();
    expect(dashboard.positions).toHaveLength(5);
    expect(dashboard.calculateTotalValue()).toBe(255443.75);
    expect(dashboard.calculateTotalCost()).toBe(254200);
    expect(dashboard.calculateTotalProfitLoss()).toBe(1243.75);
    expect(dashboard.calculatePortfolioReturn()).toBeCloseTo(0.48928, 4);
  });
  it('calculates accurate position values and gain/loss', () => {
    const dashboard = new PortfolioDashboardComponent();
    const [aapl, googl] = dashboard.positions;
    expect(dashboard.calculatePositionValue(aapl)).toBe(23287.5);
    expect(dashboard.calculatePositionPL(aapl)).toBe(1462.5);
    expect(dashboard.calculatePositionPLPercent(aapl)).toBeCloseTo(6.70103, 4);
    expect(dashboard.calculatePositionPL(googl)).toBe(-2500);
    expect(dashboard.movement(-2500)).toBe('negative');
    expect(dashboard.movement(0)).toBe('neutral');
  });
  it('combines case-insensitive search, sector and profitable-only filters', () => {
    const dashboard = new PortfolioDashboardComponent();
    dashboard.selectedSector = 'Technology';
    dashboard.showProfitableOnly = true;
    expect(dashboard.getFilteredPositions().map(p => p.symbol)).toEqual(['AAPL','MSFT']);
    dashboard.searchTerm = '  MICROSOFT ';
    expect(dashboard.getFilteredPositions().map(p => p.symbol)).toEqual(['MSFT']);
    expect(dashboard.calculateTotalValue()).toBe(255443.75);
    dashboard.searchTerm = 'zzz';
    expect(dashboard.getFilteredPositions()).toHaveLength(0);
    dashboard.clearFilters();
    expect(dashboard.getFilteredPositions()).toHaveLength(5);
  });
  it('returns allocations totaling 100 percent and does not show zero-value sectors', () => {
    const allocation = new PortfolioDashboardComponent().getAllocation();
    expect(allocation.map(x => x.sector)).toEqual(['Technology','Finance','Healthcare']);
    expect(allocation.reduce((sum,x) => sum + x.percentage,0)).toBeCloseTo(100);
  });
  it('emits order prefill only while the simulated market is open', () => {
    const dashboard = new PortfolioDashboardComponent();
    const emit = vi.spyOn(dashboard.orderRequested, 'emit');
    dashboard.requestOrder(dashboard.positions[0], 'Buy');
    expect(emit).toHaveBeenCalledWith({ symbol: 'AAPL', side: 'Buy' });
    dashboard.isMarketOpen = false;
    dashboard.requestOrder(dashboard.positions[0], 'Sell');
    expect(emit).toHaveBeenCalledTimes(1);
  });
});
