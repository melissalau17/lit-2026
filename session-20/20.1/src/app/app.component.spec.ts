import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';

describe('Standalone portfolio app', () => {
  it('renders the portfolio and conditionally changes market status', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.position-card')).toHaveLength(5);
    expect(el.querySelector('[aria-label="Buy AAPL"]')).not.toBeNull();
    fixture.componentInstance.toggleMarket();
    fixture.detectChanges();
    expect(el.querySelector('[aria-label="Buy AAPL"]')).toBeNull();
    fixture.destroy();
  });
  it('handles position actions locally only while the market is open', () => {
    const app = new AppComponent();
    app.showAction({ symbol: 'AAPL', side: 'Buy' });
    expect(app.actionNotice).toContain('buy action selected for AAPL');
    app.toggleMarket();
    app.showAction({ symbol: 'AAPL', side: 'Sell' });
    expect(app.actionNotice).toBe('');
  });
});
