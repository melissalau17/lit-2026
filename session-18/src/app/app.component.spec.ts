import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';

describe('Application integration', () => {
  it('renders portfolio viewer, four reusable cards, and the summary', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Your portfolio');
    expect(el.querySelectorAll('app-stock-card')).toHaveLength(4);
    expect(el.querySelector('[data-testid="total-value"]')?.textContent).toContain('$236,310.00');
  });
});
