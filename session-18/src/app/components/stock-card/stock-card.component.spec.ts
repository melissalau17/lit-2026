import { TestBed } from '@angular/core/testing';
import { StockCardComponent } from './stock-card.component';
import { initialHoldings } from '../../models/stock';

describe('StockCardComponent — Exercise 18.1', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [StockCardComponent] }).compileComponents();
  });

  it('renders the required input details and positive color', () => {
    const fixture = TestBed.createComponent(StockCardComponent);
    fixture.componentRef.setInput('stock', initialHoldings()[0]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';
    expect(text).toContain('AAPL');
    expect(text).toContain('Apple Inc.');
    expect(text).toContain('$155.25');
    expect(text).toContain('50,000,000');
    expect(el.querySelector('[data-testid="daily-change"]')?.classList).toContain('positive');
  });

  it('renders negative styling for a losing stock', () => {
    const fixture = TestBed.createComponent(StockCardComponent);
    fixture.componentRef.setInput('stock', initialHoldings()[3]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="daily-change"]')?.classList).toContain('negative');
    expect(el.textContent).toContain('-4.40');
  });

  it('emits the correct symbol when the remove button is clicked', () => {
    const fixture = TestBed.createComponent(StockCardComponent);
    fixture.componentRef.setInput('stock', initialHoldings()[0]);
    const emitted: string[] = [];
    fixture.componentInstance.remove.subscribe(symbol => emitted.push(symbol));
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button');
    button?.click();
    expect(emitted).toEqual(['AAPL']);
  });
  it('emits details requests in dashboard mode and hides removal', () => {
    const fixture = TestBed.createComponent(StockCardComponent);
    fixture.componentRef.setInput('stock', initialHoldings()[0]);
    fixture.componentRef.setInput('mode', 'details');
    fixture.componentRef.setInput('selected', true);
    const emitted: string[] = [];
    fixture.componentInstance.detailsRequested.subscribe(symbol => emitted.push(symbol));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.remove-btn')).toBeNull();
    const button = el.querySelector<HTMLButtonElement>('.details-button');
    expect(button?.getAttribute('aria-pressed')).toBe('true');
    button?.click();
    expect(emitted).toEqual(['AAPL']);
  });
});
