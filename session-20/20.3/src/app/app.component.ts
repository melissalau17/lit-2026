import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TradingOrderFormComponent } from './components/trading-order-form/trading-order-form.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [TradingOrderFormComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  isMarketOpen = true;
  toggleMarket(): void { this.isMarketOpen = !this.isMarketOpen; }
}
