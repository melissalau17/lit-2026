import { ChangeDetectionStrategy, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { interval, Subscription } from 'rxjs';
import {
  DEFAULT_WATCHLIST, initialQuotes, matchesQuote, nextQuote, QUOTE_INTERVAL_MS,
  quoteChange, quoteChangePercent, quoteTrend, StockQuote
} from '../../models/stock-quote';

@Component({
  selector: 'app-stock-watchlist',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './stock-watchlist.component.html',
  styleUrl: './stock-watchlist.component.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class StockWatchlistComponent implements OnInit, OnDestroy {
  quotes: StockQuote[] = initialQuotes();
  watchedSymbols: string[] = [...DEFAULT_WATCHLIST];
  searchTerm = '';
  catalogSearch = '';
  syntax: 'modern' | 'traditional' = 'modern';
  sortBy: 'added' | 'symbol' | 'price' | 'change' | 'volume' = 'added';
  notice = '';
  updateCount = 0;
  lastUpdateTime: Date | null = null;
  private updateSubscription?: Subscription;

  get isRunning(): boolean {
    return this.updateSubscription !== undefined && !this.updateSubscription.closed;
  }

  get watchlist(): StockQuote[] {
    return this.watchedSymbols.flatMap(symbol => {
      const quote = this.quotes.find(stock => stock.symbol === symbol);
      return quote ? [quote] : [];
    });
  }

  get filteredStocks(): StockQuote[] {
    // Derived every time from the current quotes: search remains applied across ticks.
    const results = this.watchlist.filter(stock => matchesQuote(stock, this.searchTerm));
    switch (this.sortBy) {
      case 'symbol': return results.sort((a, b) => a.symbol.localeCompare(b.symbol));
      case 'price': return results.sort((a, b) => b.price - a.price || a.symbol.localeCompare(b.symbol));
      case 'change': return results.sort((a, b) => quoteChangePercent(b) - quoteChangePercent(a) || a.symbol.localeCompare(b.symbol));
      case 'volume': return results.sort((a, b) => b.volume - a.volume || a.symbol.localeCompare(b.symbol));
      default: return results;
    }
  }

  get availableStocks(): StockQuote[] {
    return this.quotes.filter(stock => !this.watchedSymbols.includes(stock.symbol));
  }

  get filteredCatalog(): StockQuote[] {
    return this.availableStocks.filter(stock => matchesQuote(stock, this.catalogSearch));
  }

  get advancingCount(): number { return this.watchlist.filter(stock => quoteTrend(stock) === 'positive').length; }
  get decliningCount(): number { return this.watchlist.filter(stock => quoteTrend(stock) === 'negative').length; }
  get unchangedCount(): number { return this.watchlist.length - this.advancingCount - this.decliningCount; }

  ngOnInit(): void { this.startPriceUpdates(); }

  ngOnDestroy(): void {
    // The RxJS subscription owns the timer, so unsubscribe stops future emissions.
    this.stopPriceUpdates();
  }

  startPriceUpdates(): void {
    if (this.isRunning) return; // Guard against duplicate subscriptions.
    this.updateSubscription = interval(QUOTE_INTERVAL_MS).subscribe(() => this.updatePrices());
  }

  stopPriceUpdates(): void {
    this.updateSubscription?.unsubscribe();
    this.updateSubscription = undefined;
  }

  togglePriceUpdates(): void {
    if (this.isRunning) this.stopPriceUpdates();
    else this.startPriceUpdates();
  }

  updatePrices(): void {
    this.quotes = this.quotes.map(stock => nextQuote(stock));
    this.updateCount++;
    this.lastUpdateTime = new Date();
  }

  addStock(symbol: string): void {
    const normalized = symbol.trim().toUpperCase();
    if (!this.quotes.some(stock => stock.symbol === normalized) || this.watchedSymbols.includes(normalized)) return;
    this.watchedSymbols = [...this.watchedSymbols, normalized];
    this.notice = normalized + ' added to your watchlist.';
    // An added stock might not match the current watchlist search. Keep the filter explicit.
  }

  removeStock(symbol: string): void {
    if (!this.watchedSymbols.includes(symbol)) return;
    this.watchedSymbols = this.watchedSymbols.filter(item => item !== symbol);
    this.notice = symbol + ' removed from your watchlist.';
  }

  clearSearch(): void { this.searchTerm = ''; }
  clearCatalogSearch(): void { this.catalogSearch = ''; }

  resetWatchlist(): void {
    this.stopPriceUpdates();
    this.quotes = initialQuotes();
    this.watchedSymbols = [...DEFAULT_WATCHLIST];
    this.searchTerm = '';
    this.catalogSearch = '';
    this.sortBy = 'added';
    this.updateCount = 0;
    this.lastUpdateTime = null;
    this.notice = 'Sample watchlist restored. Updates paused.';
  }

  trackBySymbol(_: number, stock: StockQuote): string { return stock.symbol; }
  getChange(stock: StockQuote): number { return quoteChange(stock); }
  getChangePercent(stock: StockQuote): number { return quoteChangePercent(stock); }
  getTrend(stock: StockQuote): 'positive' | 'negative' | 'neutral' { return quoteTrend(stock); }

  getTrendColor(stock: StockQuote): string {
    const trend = this.getTrend(stock);
    return trend === 'positive' ? '#1b8767' : trend === 'negative' ? '#cf5a54' : '#a4b3ae';
  }
}
