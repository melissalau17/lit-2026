import {
  initialQuotes, matchesQuote, nextQuote, quoteChange, quoteChangePercent, quoteTrend
} from './stock-quote';

describe('Stock quote model', () => {
  it('calculates change against the previous quote', () => {
    const apple = initialQuotes()[0];
    expect(quoteChange(apple)).toBe(2.5);
    expect(quoteChangePercent(apple)).toBeCloseTo(1.63666, 4);
    expect(quoteTrend(apple)).toBe('positive');
  });

  it('identifies declining and unchanged prices', () => {
    const quotes = initialQuotes();
    expect(quoteChange(quotes[1])).toBe(-25);
    expect(quoteTrend(quotes[1])).toBe('negative');
    expect(quoteTrend(quotes[7])).toBe('neutral');
  });

  it('avoids division by zero', () => {
    expect(quoteChangePercent({ ...initialQuotes()[0], previousPrice: 0 })).toBe(0);
  });

  it('matches trimmed case-insensitive symbol and company search', () => {
    const apple = initialQuotes()[0];
    expect(matchesQuote(apple, ' aapl ')).toBe(true);
    expect(matchesQuote(apple, 'APPLE')).toBe(true);
    expect(matchesQuote(apple, 'Tesla')).toBe(false);
  });

  it('generates new immutable quotes with bounded movements', () => {
    const original = initialQuotes()[0];
    const updated = nextQuote(original, () => 0.99);
    expect(updated.previousPrice).toBe(155.25);
    expect(updated.price).toBe(156.77);
    expect(updated.volume).toBeGreaterThan(original.volume);
    expect(updated.volume).toBeLessThanOrEqual(original.volume * 1.05);
    expect(original.price).toBe(155.25);
    expect(Math.abs(quoteChangePercent(updated))).toBeLessThanOrEqual(1.01);
  });

  it('keeps the simulated price positive and volume non-negative', () => {
    const stock = { ...initialQuotes()[0], price: 0.01, volume: 0 };
    const updated = nextQuote(stock, () => 0);
    expect(updated.price).toBe(0.01);
    expect(updated.volume).toBe(0);
  });
});
