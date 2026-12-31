import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { StockWatchlistComponent } from './components/stock-watchlist/stock-watchlist.component';

describe('Standalone watchlist app', () => {
  it('renders the initial stock list', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.stock-row')).toHaveLength(4);
    fixture.destroy();
  });
  it('destroys the subscription when closed and creates a fresh component when opened', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const original: StockWatchlistComponent = fixture.debugElement.query(By.directive(StockWatchlistComponent)).componentInstance;
    original.addStock('AMZN');
    expect(original.isRunning).toBe(true);
    fixture.componentInstance.toggleWatchlist();
    fixture.detectChanges();
    expect(original.isRunning).toBe(false);
    expect(fixture.debugElement.query(By.directive(StockWatchlistComponent))).toBeNull();
    fixture.componentInstance.toggleWatchlist();
    fixture.detectChanges();
    const fresh: StockWatchlistComponent = fixture.debugElement.query(By.directive(StockWatchlistComponent)).componentInstance;
    expect(fresh).not.toBe(original);
    expect(fresh.watchlist).toHaveLength(4);
    expect(fresh.isRunning).toBe(true);
    fixture.destroy();
    expect(fresh.isRunning).toBe(false);
  });
});
