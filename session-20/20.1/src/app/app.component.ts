import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PortfolioDashboardComponent } from './components/portfolio-dashboard/portfolio-dashboard.component';
import { OrderPrefill } from './models/portfolio';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [PortfolioDashboardComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  isMarketOpen = true;
  actionNotice = '';
  toggleMarket(): void {
    this.isMarketOpen = !this.isMarketOpen;
    this.actionNotice = '';
  }
  showAction(order: OrderPrefill): void {
    if (this.isMarketOpen) this.actionNotice = `Simulated ${order.side.toLowerCase()} action selected for ${order.symbol}. No order was sent.`;
  }
}
