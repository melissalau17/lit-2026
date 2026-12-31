import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  cost, OrderPrefill, OrderSide, profitLoss, profitLossPercent, SAMPLE_POSITIONS,
  SECTORS, StockPosition, trend, value
} from '../../models/portfolio';

@Component({
  selector: 'app-portfolio-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './portfolio-dashboard.component.html',
  styleUrl: './portfolio-dashboard.component.css'
})
export class PortfolioDashboardComponent {
  @Input() isMarketOpen = true;
  @Input() actionNotice = '';
  @Output() marketToggle = new EventEmitter<void>();
  @Output() orderRequested = new EventEmitter<OrderPrefill>();

  readonly positions = SAMPLE_POSITIONS;
  readonly sectors = SECTORS;
  searchTerm = '';
  selectedSector = '';
  showProfitableOnly = false;

  calculatePositionValue = value;
  calculatePositionPL = profitLoss;
  calculatePositionPLPercent = profitLossPercent;
  movement = trend;

  calculateTotalValue(): number {
    return this.positions.reduce((sum, position) => sum + value(position), 0);
  }
  calculateTotalCost(): number {
    return this.positions.reduce((sum, position) => sum + cost(position), 0);
  }
  calculateTotalProfitLoss(): number {
    return this.positions.reduce((sum, position) => sum + profitLoss(position), 0);
  }
  calculatePortfolioReturn(): number {
    const totalCost = this.calculateTotalCost();
    return totalCost > 0 ? this.calculateTotalProfitLoss() / totalCost * 100 : 0;
  }
  getFilteredPositions(): StockPosition[] {
    const query = this.searchTerm.trim().toLowerCase();
    return this.positions.filter(position =>
      (position.symbol.toLowerCase().includes(query) || position.name.toLowerCase().includes(query)) &&
      (!this.selectedSector || position.sector === this.selectedSector) &&
      (!this.showProfitableOnly || profitLoss(position) > 0)
    );
  }
  getAllocation(): { sector: string; percentage: number; color: string }[] {
    const total = this.calculateTotalValue();
    const colors = ['#166b58', '#55a28b', '#a4c7b9', '#d6e8de'];
    return this.sectors.map((sector, index) => ({
      sector,
      percentage: total > 0 ? this.positions.filter(p => p.sector === sector)
        .reduce((sum, p) => sum + value(p), 0) / total * 100 : 0,
      color: colors[index]
    })).filter(item => item.percentage > 0);
  }
  clearFilters(): void {
    this.searchTerm = '';
    this.selectedSector = '';
    this.showProfitableOnly = false;
  }
  trackBySymbol(_: number, position: StockPosition): string { return position.symbol; }
  requestOrder(position: StockPosition, side: OrderSide): void {
    if (this.isMarketOpen) this.orderRequested.emit({ symbol: position.symbol, side });
  }
}
