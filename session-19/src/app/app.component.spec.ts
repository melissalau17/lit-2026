import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { StockWatchlistComponent } from './components/stock-watchlist/stock-watchlist.component';

describe('App integration and lifecycle', () => {
  it('renders symbols, current prices and dynamic movement classes', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Market watchlist');
    expect(el.querySelectorAll('.stock-row')).toHaveLength(4);
    const row = el.querySelector('.stock-row');
    expect(row?.textContent).toContain('$155.25');
    expect(row?.querySelector('.trend')?.classList).toContain('positive');
    expect(el.querySelectorAll('.stock-row .trend.negative')).toHaveLength(2);
    fixture.destroy();
  });

  it('destroys the original watchlist subscription and mounts a fresh instance', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    const first: StockWatchlistComponent = fixture.debugElement.query(By.directive(StockWatchlistComponent)).componentInstance;
    expect(first.isRunning).toBe(true);
    first.addStock('AMZN');
    fixture.componentInstance.toggleWatchlist();
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(StockWatchlistComponent))).toBeNull();
    expect(first.isRunning).toBe(false);

    fixture.componentInstance.toggleWatchlist();
    fixture.detectChanges();
    const second: StockWatchlistComponent = fixture.debugElement.query(By.directive(StockWatchlistComponent)).componentInstance;
    expect(second).not.toBe(first);
    expect(second.watchlist).toHaveLength(4);
    expect(second.isRunning).toBe(true);
    fixture.destroy();
    expect(second.isRunning).toBe(false);
  });
});
