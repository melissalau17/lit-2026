import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  holdingProfitLoss, holdingValue, priceChange, priceChangePercent, StockHolding
} from '../../models/stock';

// Exercise 18.1: A reusable, data-driven child component.
@Component({
  selector: 'app-stock-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stock-card.component.html',
  styleUrl: './stock-card.component.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class StockCardComponent {
  @Input({ required: true }) stock!: StockHolding;
  @Output() remove = new EventEmitter<string>();

  getPriceChange(): number { return priceChange(this.stock); }
  getPriceChangePercent(): number { return priceChangePercent(this.stock); }
  getHoldingValue(): number { return holdingValue(this.stock); }
  getProfitLoss(): number { return holdingProfitLoss(this.stock); }

  getChangeClass(value: number): 'positive' | 'negative' | 'neutral' {
    return value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral';
  }

  onRemove(): void {
    this.remove.emit(this.stock.symbol);
  }
}
