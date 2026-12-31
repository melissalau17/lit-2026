import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderPrefill, OrderSide, OrderType, SAMPLE_POSITIONS } from '../../models/portfolio';
import { initialQuotes } from '../../models/stock-quote';

@Component({
  selector: 'app-trading-order-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './trading-order-form.component.html',
  styleUrl: './trading-order-form.component.css'
})
export class TradingOrderFormComponent implements OnInit {
  @Input() isMarketOpen = true;
  @Input() prefill: OrderPrefill | null = null;
  syntax: 'modern' | 'traditional' = 'modern';

  // Portfolio prices and additional watchlist fixtures are a separate static reference.
  readonly securities = [
    ...SAMPLE_POSITIONS.map(position => ({ symbol: position.symbol, name: position.name, price: position.currentPrice })),
    ...initialQuotes().filter(quote => !SAMPLE_POSITIONS.some(p => p.symbol === quote.symbol))
      .map(quote => ({ symbol: quote.symbol, name: quote.companyName, price: quote.price }))
  ];
  readonly orderTypes: readonly OrderType[] = ['Market', 'Limit', 'Stop'];
  symbol = '';
  side: OrderSide = 'Buy';
  orderType: OrderType = 'Market';
  quantity: number | null = 1;
  limitPrice: number | null = null;
  stopPrice: number | null = null;
  submittedMessage = '';

  ngOnInit(): void {
    if (this.prefill && this.securities.some(item => item.symbol === this.prefill?.symbol)) {
      this.symbol = this.prefill.symbol;
      this.side = this.prefill.side;
    }
  }

  get selectedSecurity() { return this.securities.find(item => item.symbol === this.symbol); }
  get quantityValid(): boolean { return this.quantity !== null && Number.isSafeInteger(this.quantity) && this.quantity >= 1; }
  validPrice(price: number | null): boolean { return price !== null && Number.isFinite(price) && price >= 0.01; }

  get referencePrice(): number | null {
    switch (this.orderType) {
      case 'Market': return this.selectedSecurity?.price ?? null;
      case 'Limit': return this.validPrice(this.limitPrice) ? this.limitPrice : null;
      case 'Stop': return this.validPrice(this.stopPrice) ? this.stopPrice : null;
    }
  }

  get estimatedTotal(): number | null {
    if (!this.selectedSecurity || !this.quantityValid || this.quantity === null || this.referencePrice === null) return null;
    const total = this.quantity * this.referencePrice;
    return Number.isFinite(total) ? Math.round(total * 100) / 100 : null;
  }

  get formValid(): boolean {
    return this.estimatedTotal !== null && Number.isFinite(this.estimatedTotal) && this.estimatedTotal > 0;
  }
  get canSubmit(): boolean { return this.formValid && this.isMarketOpen; }

  changeOrderType(type: OrderType): void {
    this.orderType = type;
    // Do not carry hidden limit/stop prices into a different order type.
    this.limitPrice = null;
    this.stopPrice = null;
    this.onEdit();
  }
  onEdit(): void { this.submittedMessage = ''; }
  reset(): void {
    this.symbol = '';
    this.side = 'Buy';
    this.quantity = 1;
    this.changeOrderType('Market');
  }
  placeOrder(): void {
    if (!this.canSubmit) return;
    this.submittedMessage = `Simulated ${this.side.toLowerCase()} order recorded: ${this.quantity} ${this.symbol} (${this.orderType}). No real order was sent.`;
  }
}
