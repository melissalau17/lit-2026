import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PortfolioDashboardComponent } from './components/portfolio-dashboard/portfolio-dashboard.component';
import { StockWatchlistComponent } from './components/stock-watchlist/stock-watchlist.component';
import { TradingOrderFormComponent } from './components/trading-order-form/trading-order-form.component';
import { OrderPrefill } from './models/portfolio';

type View = 'portfolio' | 'watchlist' | 'orders';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [PortfolioDashboardComponent, StockWatchlistComponent, TradingOrderFormComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  view: View = 'portfolio';
  isMarketOpen = true;
  orderPrefill: OrderPrefill | null = null;

  navigate(view: View): void {
    if (this.view === view) return;
    this.orderPrefill = null;
    this.view = view;
  }
  openOrder(prefill: OrderPrefill): void {
    this.orderPrefill = prefill;
    this.view = 'orders';
  }
  toggleMarket(): void { this.isMarketOpen = !this.isMarketOpen; }
}
