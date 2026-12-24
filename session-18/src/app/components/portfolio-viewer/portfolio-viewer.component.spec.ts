import { PortfolioViewerComponent } from './portfolio-viewer.component';

describe('PortfolioViewerComponent — Exercise 18.2', () => {
  let viewer: PortfolioViewerComponent;
  beforeEach(() => { viewer = new PortfolioViewerComponent(); });

  it('starts with the four sample holdings and accurate totals', () => {
    expect(viewer.stocks).toHaveLength(4);
    expect(viewer.getTotalPortfolioValue()).toBe(236310);
    expect(viewer.getTotalProfitLoss()).toBe(4810);
  });

  it('adds a selected stock and updates all totals', () => {
    viewer.onStockSelected('AMZN');
    viewer.shares = 10;
    viewer.purchasePrice = 180;
    viewer.addStock();
    expect(viewer.stocks).toHaveLength(5);
    expect(viewer.getTotalPortfolioValue()).toBe(238162);
    expect(viewer.getTotalInvestment()).toBe(233300);
    expect(viewer.getTotalProfitLoss()).toBe(4862);
    expect(viewer.notice).toContain('AMZN added');
    expect(viewer.selectedSymbol).toBe('');
  });

  it('rejects duplicated holdings', () => {
    viewer.onStockSelected('AAPL');
    viewer.addStock();
    expect(viewer.formError).toContain('already');
    expect(viewer.stocks).toHaveLength(4);
  });

  it('rejects missing stock and invalid share counts', () => {
    viewer.addStock();
    expect(viewer.formError).toContain('Choose a stock');
    viewer.onStockSelected('AMZN');
    for (const value of [null, -1, 0, 1.5, Infinity, 1000001]) {
      viewer.shares = value;
      viewer.addStock();
      expect(viewer.formError).toContain('whole number');
    }
    expect(viewer.stocks).toHaveLength(4);
  });

  it('rejects invalid purchase prices', () => {
    viewer.onStockSelected('AMZN');
    for (const value of [null, -1, 0, NaN, 1.111]) {
      viewer.purchasePrice = value;
      viewer.addStock();
      expect(viewer.formError).toContain('purchase price');
    }
    expect(viewer.stocks).toHaveLength(4);
  });

  it('removes a stock, recalculates, and allows it to be added again', () => {
    viewer.removeStock('AAPL');
    expect(viewer.stocks).toHaveLength(3);
    expect(viewer.getTotalPortfolioValue()).toBe(220785);
    expect(viewer.availableStocks.some(quote => quote.symbol === 'AAPL')).toBe(true);
  });

  it('handles a fully empty portfolio and restores the sample', () => {
    for (const stock of [...viewer.stocks]) viewer.removeStock(stock.symbol);
    expect(viewer.getTotalPortfolioValue()).toBe(0);
    expect(viewer.getTotalProfitLossPercent()).toBe(0);
    viewer.resetPortfolio();
    expect(viewer.stocks).toHaveLength(4);
    expect(viewer.getTotalPortfolioValue()).toBe(236310);
  });
});
