import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { StockWatchlistComponent } from './components/stock-watchlist/stock-watchlist.component';
import { TradingOrderFormComponent } from './components/trading-order-form/trading-order-form.component';

describe('App integration', () => {
  it('shows the portfolio and passes order prefill when navigating', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain('Portfolio dashboard');
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.position-card')).toHaveLength(5);
    fixture.componentInstance.openOrder({ symbol: 'MSFT', side: 'Sell' });
    fixture.detectChanges();
    const order: TradingOrderFormComponent = fixture.debugElement.query(By.directive(TradingOrderFormComponent)).componentInstance;
    expect(order.symbol).toBe('MSFT');
    expect(order.side).toBe('Sell');
    fixture.destroy();
  });

  it('destroys the watchlist subscription when navigating away', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    fixture.componentInstance.navigate('watchlist');
    fixture.detectChanges();
    const first: StockWatchlistComponent = fixture.debugElement.query(By.directive(StockWatchlistComponent)).componentInstance;
    expect(first.isRunning).toBe(true);
    fixture.componentInstance.navigate('portfolio');
    fixture.detectChanges();
    expect(first.isRunning).toBe(false);
    expect(fixture.debugElement.query(By.directive(StockWatchlistComponent))).toBeNull();
    fixture.destroy();
  });

  it('shares simulated market status with the order form', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    fixture.componentInstance.toggleMarket();
    fixture.componentInstance.navigate('orders');
    fixture.detectChanges();
    const order: TradingOrderFormComponent = fixture.debugElement.query(By.directive(TradingOrderFormComponent)).componentInstance;
    expect(order.isMarketOpen).toBe(false);
    expect(order.canSubmit).toBe(false);
    fixture.destroy();
  });
});
