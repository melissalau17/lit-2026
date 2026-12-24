import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PortfolioViewerComponent } from './components/portfolio-viewer/portfolio-viewer.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [PortfolioViewerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class AppComponent {}
