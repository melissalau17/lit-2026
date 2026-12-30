import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StockWatchlistComponent } from './components/stock-watchlist/stock-watchlist.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, StockWatchlistComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class AppComponent {
  watchlistOpen = true;

  toggleWatchlist(): void {
    this.watchlistOpen = !this.watchlistOpen;
  }
}
