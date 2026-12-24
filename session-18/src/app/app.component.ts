import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TradingDashboardComponent } from './components/trading-dashboard/trading-dashboard.component';
import { PortfolioViewerComponent } from './components/portfolio-viewer/portfolio-viewer.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, PortfolioViewerComponent, TradingDashboardComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class AppComponent {
  view: 'portfolio' | 'dashboard' = 'portfolio';

  showView(view: 'portfolio' | 'dashboard'): void {
    this.view = view;
  }
}
