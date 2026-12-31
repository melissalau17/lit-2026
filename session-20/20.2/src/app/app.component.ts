import { ChangeDetectionStrategy, Component } from '@angular/core';
import { StockWatchlistComponent } from './components/stock-watchlist/stock-watchlist.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [StockWatchlistComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  watchlistOpen = true;
  toggleWatchlist(): void { this.watchlistOpen = !this.watchlistOpen; }
}
