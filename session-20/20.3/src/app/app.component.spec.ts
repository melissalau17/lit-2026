import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { TradingOrderFormComponent } from './components/trading-order-form/trading-order-form.component';

describe('Standalone order form app', () => {
  it('renders a blank form and disabled submission', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Order ticket');
    expect((el.querySelector('button[type=submit]') as HTMLButtonElement).disabled).toBe(true);
    fixture.destroy();
  });
  it('uses a local market-status toggle to control order submission', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const child: TradingOrderFormComponent = fixture.debugElement.query(By.directive(TradingOrderFormComponent)).componentInstance;
    child.symbol = 'AAPL';
    expect(child.canSubmit).toBe(true);
    fixture.componentInstance.toggleMarket();
    fixture.detectChanges();
    expect(child.canSubmit).toBe(false);
    fixture.componentInstance.toggleMarket();
    fixture.detectChanges();
    expect(child.canSubmit).toBe(true);
    fixture.destroy();
  });
});
