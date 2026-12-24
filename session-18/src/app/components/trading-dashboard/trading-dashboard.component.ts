import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StockCardComponent } from '../stock-card/stock-card.component';
import {
  holdingCost, holdingProfitLoss, holdingValue, initialHoldings, portfolioTotals,
  roundMoney, StockHolding
} from '../../models/stock';

// Exercise 18.3: educational quote stream and trading dashboard.
@Component({
  selector: 'app-trading-dashboard',
  standalone: true,
  imports: [CommonModule, StockCardComponent],
  templateUrl: './trading-dashboard.component.html',
  styleUrl: './trading-dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class TradingDashboardComponent implements OnInit, OnDestroy {
  stocks: StockHolding[] = initialHoldings();
  selectedSymbol: string | null = null;
  updateCount = 0;
  lastUpdated: Date | null = null;
  isRunning = false;
  @ViewChildren(StockCardComponent) private cards?: QueryList<StockCardComponent>;
  private panel?: ElementRef<HTMLElement>;
  @ViewChild('positionPanel')
  set positionPanel(panel: ElementRef<HTMLElement> | undefined) {
    this.panel = panel;
    // Move keyboard focus to the newly rendered details and scroll into view on mobile.
    panel?.nativeElement.focus();
  }
  private priceUpdateInterval: ReturnType<typeof setInterval> | undefined;

  get selectedStock(): StockHolding | null {
    return this.stocks.find(stock => stock.symbol === this.selectedSymbol) ?? null;
  }

  get totals() { return portfolioTotals(this.stocks); }

  ngOnInit(): void {
    this.startPriceUpdates();
  }

  ngOnDestroy(): void {
    this.stopPriceUpdates();
  }

  startPriceUpdates(): void {
    // Starting twice must not create two concurrent timers.
    if (this.priceUpdateInterval !== undefined) return;
    this.isRunning = true;
    this.priceUpdateInterval = setInterval(() => this.updatePrices(), 3000);
  }

  stopPriceUpdates(): void {
    if (this.priceUpdateInterval !== undefined) {
      clearInterval(this.priceUpdateInterval);
      this.priceUpdateInterval = undefined;
    }
    this.isRunning = false;
  }

  togglePriceUpdates(): void {
    if (this.isRunning) this.stopPriceUpdates();
    else this.startPriceUpdates();
  }

  updatePrices(): void {
    // Each tick changes price by up to 2%, and volume by up to 5%.
    // A new array/objects keep selected details in sync with the latest quotes.
    this.stocks = this.stocks.map(stock => {
      const priceChange = (Math.random() - 0.5) * 0.04;
      const volumeChange = (Math.random() - 0.5) * 0.10;
      return {
        ...stock,
        currentPrice: Math.max(0.01, roundMoney(stock.currentPrice * (1 + priceChange))),
        volume: Math.max(0, Math.floor(stock.volume * (1 + volumeChange)))
      };
    });
    this.updateCount++;
    this.lastUpdated = new Date();
  }

  resetDashboard(): void {
    this.stopPriceUpdates();
    this.stocks = initialHoldings();
    this.selectedSymbol = null;
    this.updateCount = 0;
    this.lastUpdated = null;
  }

  selectStock(symbol: string): void {
    if (this.stocks.some(stock => stock.symbol === symbol)) {
      this.selectedSymbol = symbol;
      this.panel?.nativeElement.focus();
    }
  }

  clearSelection(): void {
    const symbol = this.selectedSymbol;
    this.selectedSymbol = null;
    this.cards?.find(card => card.stock.symbol === symbol)?.focusDetailsButton();
  }

  trackBySymbol(_: number, stock: StockHolding): string { return stock.symbol; }

  getTotalPortfolioValue(): number { return this.totals.totalValue; }
  getTotalInvestment(): number { return this.totals.totalInvestment; }
  getTotalProfitLoss(): number { return this.totals.profitLoss; }
  getTotalProfitLossPercent(): number { return this.totals.profitLossPercent; }
  getStockProfitLoss(stock: StockHolding): number { return holdingProfitLoss(stock); }
  getStockValue(stock: StockHolding): number { return holdingValue(stock); }
  getStockCost(stock: StockHolding): number { return holdingCost(stock); }

  getStockProfitLossPercent(stock: StockHolding): number {
    const cost = holdingCost(stock);
    return cost > 0 ? holdingProfitLoss(stock) / cost * 100 : 0;
  }

  getChangeClass(value: number): 'positive' | 'negative' | 'neutral' {
    return value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral';
  }
}
