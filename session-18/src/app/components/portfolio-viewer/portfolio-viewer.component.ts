import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StockCardComponent } from '../stock-card/stock-card.component';
import { initialHoldings, MARKET_QUOTES, portfolioTotals, StockHolding } from '../../models/stock';

// Exercise 18.2: The parent owns the portfolio; child cards emit remove requests.
@Component({
  selector: 'app-portfolio-viewer',
  standalone: true,
  imports: [CommonModule, FormsModule, StockCardComponent],
  templateUrl: './portfolio-viewer.component.html',
  styleUrl: './portfolio-viewer.component.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class PortfolioViewerComponent {
  stocks: StockHolding[] = initialHoldings();
  readonly quotes = MARKET_QUOTES;
  selectedSymbol = '';
  shares: number | null = 1;
  purchasePrice: number | null = null;
  formError = '';
  notice = '';

  get totals() { return portfolioTotals(this.stocks); }

  get availableStocks() {
    return this.quotes.filter(quote => !this.stocks.some(holding => holding.symbol === quote.symbol));
  }

  getTotalPortfolioValue(): number { return this.totals.totalValue; }
  getTotalInvestment(): number { return this.totals.totalInvestment; }
  getTotalProfitLoss(): number { return this.totals.profitLoss; }
  getTotalProfitLossPercent(): number { return this.totals.profitLossPercent; }

  trackBySymbol(_: number, stock: StockHolding): string {
    return stock.symbol;
  }

  onStockSelected(symbol: string): void {
    this.selectedSymbol = symbol;
    const quote = this.quotes.find(item => item.symbol === symbol);
    this.purchasePrice = quote?.currentPrice ?? null;
    this.formError = '';
    this.notice = '';
  }

  addStock(): void {
    this.notice = '';
    this.formError = '';
    const stock = this.quotes.find(item => item.symbol === this.selectedSymbol);
    if (!stock) {
      this.formError = 'Choose a stock to add.';
      return;
    }
    if (this.stocks.some(item => item.symbol === stock.symbol)) {
      this.formError = 'This stock is already in your portfolio.';
      return;
    }
    const { shares, purchasePrice } = this;
    // Explicit checks are required because ngModel can return null for empty inputs.
    if (shares === null || !Number.isSafeInteger(shares) || shares < 1 || shares > 1_000_000) {
      this.formError = 'Enter a whole number of shares between 1 and 1,000,000.';
      return;
    }
    if (purchasePrice === null || !Number.isFinite(purchasePrice) ||
        purchasePrice < 0.01 || purchasePrice > 1_000_000 ||
        Math.abs(purchasePrice * 100 - Math.round(purchasePrice * 100)) > 1e-6) {
      this.formError = 'Enter a purchase price from $0.01 to $1,000,000, with up to two decimal places.';
      return;
    }
    this.stocks = [...this.stocks, { ...stock, shares, purchasePrice }];
    this.notice = stock.symbol + ' added to your portfolio.';
    this.selectedSymbol = '';
    this.shares = 1;
    this.purchasePrice = null;
  }

  removeStock(symbol: string): void {
    if (!this.stocks.some(item => item.symbol === symbol)) return;
    this.stocks = this.stocks.filter(item => item.symbol !== symbol);
    this.notice = symbol + ' removed from your portfolio.';
    this.formError = '';
  }

  resetPortfolio(): void {
    this.stocks = initialHoldings();
    this.selectedSymbol = '';
    this.shares = 1;
    this.purchasePrice = null;
    this.formError = '';
    this.notice = 'Sample portfolio restored.';
  }
}
