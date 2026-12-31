import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StockWatchlistComponent } from './stock-watchlist.component';

describe('StockWatchlistComponent', () => {
  let watchlist: StockWatchlistComponent;

  beforeEach(() => {
    vi.useFakeTimers();
    watchlist = new StockWatchlistComponent();
  });

  afterEach(() => {
    watchlist.ngOnDestroy();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('starts with four watched stocks and accurate market counts', () => {
    expect(watchlist.watchlist.map(stock => stock.symbol)).toEqual(['AAPL', 'GOOGL', 'MSFT', 'TSLA']);
    expect(watchlist.availableStocks).toHaveLength(4);
    expect(watchlist.advancingCount).toBe(2);
    expect(watchlist.decliningCount).toBe(2);
    expect(watchlist.unchangedCount).toBe(0);
  });

  it('filters by symbol or company without mutating the watchlist', () => {
    watchlist.searchTerm = '  alphabet ';
    expect(watchlist.filteredStocks.map(stock => stock.symbol)).toEqual(['GOOGL']);
    expect(watchlist.watchlist).toHaveLength(4);
    watchlist.searchTerm = 'missing';
    expect(watchlist.filteredStocks).toHaveLength(0);
    watchlist.clearSearch();
    expect(watchlist.filteredStocks).toHaveLength(4);
  });

  it('filters only non-watched catalog quotes', () => {
    watchlist.catalogSearch = 'nvidia';
    expect(watchlist.filteredCatalog.map(stock => stock.symbol)).toEqual(['NVDA']);
    watchlist.catalogSearch = 'AAPL';
    expect(watchlist.filteredCatalog).toHaveLength(0);
    watchlist.clearCatalogSearch();
    expect(watchlist.filteredCatalog).toHaveLength(4);
  });

  it('adds a stock without duplicates, and rejects unknown symbols', () => {
    watchlist.addStock(' amzn ');
    watchlist.addStock('AMZN');
    watchlist.addStock('UNKNOWN');
    expect(watchlist.watchlist).toHaveLength(5);
    expect(watchlist.watchlist.at(-1)?.symbol).toBe('AMZN');
    expect(watchlist.availableStocks.some(stock => stock.symbol === 'AMZN')).toBe(false);
    expect(watchlist.notice).toContain('AMZN added');
  });

  it('removes a stock and allows it to be re-added', () => {
    watchlist.removeStock('AAPL');
    expect(watchlist.watchlist).toHaveLength(3);
    expect(watchlist.availableStocks.some(stock => stock.symbol === 'AAPL')).toBe(true);
    watchlist.addStock('AAPL');
    expect(watchlist.watchlist).toHaveLength(4);
  });

  it('handles an empty watchlist and zero summary counts', () => {
    for (const symbol of [...watchlist.watchedSymbols]) watchlist.removeStock(symbol);
    expect(watchlist.watchlist).toHaveLength(0);
    expect(watchlist.availableStocks).toHaveLength(8);
    expect(watchlist.advancingCount + watchlist.decliningCount + watchlist.unchangedCount).toBe(0);
  });

  it('starts updates in ngOnInit and emits after three seconds', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    watchlist.ngOnInit();
    expect(watchlist.isRunning).toBe(true);
    vi.advanceTimersByTime(2999);
    expect(watchlist.updateCount).toBe(0);
    vi.advanceTimersByTime(1);
    expect(watchlist.updateCount).toBe(1);
    expect(watchlist.watchlist[0].price).toBe(156.77);
    expect(watchlist.lastUpdateTime).toBeInstanceOf(Date);
    expect(watchlist.advancingCount).toBe(4);
  });

  it('retains active search filters and latest prices across ticks', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    watchlist.searchTerm = 'Apple';
    watchlist.catalogSearch = 'Amazon';
    watchlist.ngOnInit();
    vi.advanceTimersByTime(3000);
    expect(watchlist.filteredStocks.map(stock => stock.symbol)).toEqual(['AAPL']);
    expect(watchlist.filteredStocks[0].price).toBe(156.77);
    expect(watchlist.filteredCatalog[0].symbol).toBe('AMZN');
    const latest = watchlist.filteredCatalog[0].price;
    watchlist.addStock('AMZN');
    expect(watchlist.watchlist.find(stock => stock.symbol === 'AMZN')?.price).toBe(latest);
  });

  it('guards against duplicate active subscriptions', () => {
    watchlist.startPriceUpdates();
    watchlist.startPriceUpdates();
    vi.advanceTimersByTime(3000);
    expect(watchlist.updateCount).toBe(1);
  });

  it('pauses and resumes the RxJS interval', () => {
    watchlist.ngOnInit();
    watchlist.togglePriceUpdates();
    expect(watchlist.isRunning).toBe(false);
    vi.advanceTimersByTime(9000);
    expect(watchlist.updateCount).toBe(0);
    watchlist.togglePriceUpdates();
    vi.advanceTimersByTime(3000);
    expect(watchlist.updateCount).toBe(1);
  });

  it('unsubscribes on ngOnDestroy so no more updates occur', () => {
    watchlist.ngOnInit();
    vi.advanceTimersByTime(3000);
    watchlist.ngOnDestroy();
    vi.advanceTimersByTime(12000);
    expect(watchlist.isRunning).toBe(false);
    expect(watchlist.updateCount).toBe(1);
  });

  it('reset restores original list, clears filters and pauses updates', () => {
    watchlist.ngOnInit();
    watchlist.addStock('AMZN');
    watchlist.removeStock('AAPL');
    watchlist.searchTerm = 'x';
    watchlist.catalogSearch = 'y';
    vi.advanceTimersByTime(3000);
    watchlist.resetWatchlist();
    vi.advanceTimersByTime(6000);
    expect(watchlist.watchlist.map(stock => stock.symbol)).toEqual(['AAPL', 'GOOGL', 'MSFT', 'TSLA']);
    expect(watchlist.watchlist[0].price).toBe(155.25);
    expect(watchlist.searchTerm).toBe('');
    expect(watchlist.catalogSearch).toBe('');
    expect(watchlist.updateCount).toBe(0);
    expect(watchlist.lastUpdateTime).toBeNull();
    expect(watchlist.isRunning).toBe(false);
  });
});

describe('Session 20 watchlist sorting and syntax', () => {
  it('sorts by symbol, price, percentage change and volume without mutating membership', () => {
    const watchlist = new StockWatchlistComponent();
    watchlist.addStock('AMZN');
    watchlist.sortBy = 'symbol';
    expect(watchlist.filteredStocks.map(s => s.symbol)).toEqual(['AAPL','AMZN','GOOGL','MSFT','TSLA']);
    watchlist.sortBy = 'price';
    expect(watchlist.filteredStocks[0].symbol).toBe('AMZN');
    watchlist.sortBy = 'change';
    expect(watchlist.filteredStocks[0].symbol).toBe('MSFT');
    watchlist.sortBy = 'volume';
    expect(watchlist.filteredStocks[0].symbol).toBe('AAPL');
    expect(watchlist.watchedSymbols).toEqual(['AAPL','GOOGL','MSFT','TSLA','AMZN']);
  });
  it('retains data and filters when switching template syntax', () => {
    const watchlist = new StockWatchlistComponent();
    watchlist.addStock('AMZN');
    watchlist.searchTerm = 'AMZN';
    watchlist.sortBy = 'price';
    watchlist.syntax = 'traditional';
    expect(watchlist.filteredStocks.map(s => s.symbol)).toEqual(['AMZN']);
    watchlist.syntax = 'modern';
    expect(watchlist.filteredStocks.map(s => s.symbol)).toEqual(['AMZN']);
  });
  it('restores added order when resetting the sample', () => {
    const watchlist = new StockWatchlistComponent();
    watchlist.sortBy = 'price';
    watchlist.resetWatchlist();
    expect(watchlist.sortBy).toBe('added');
    expect(watchlist.filteredStocks[0].symbol).toBe('AAPL');
  });
});
