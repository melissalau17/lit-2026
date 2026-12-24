import {
  holdingCost, holdingProfitLoss, holdingValue, initialHoldings, MARKET_QUOTES,
  portfolioTotals, priceChange, priceChangePercent
} from './stock';

describe('Trading calculation helpers', () => {
  it('calculates the positive daily price change against previous close', () => {
    const apple = MARKET_QUOTES[0];
    expect(priceChange(apple)).toBe(1.55);
    expect(priceChangePercent(apple)).toBeCloseTo(1.00846, 4);
  });

  it('calculates a negative daily price change', () => {
    const tesla = MARKET_QUOTES[3];
    expect(priceChange(tesla)).toBe(-4.40);
    expect(priceChangePercent(tesla)).toBeCloseTo(-1.99818, 4);
  });

  it('returns zero for the percentage if previous close is zero', () => {
    expect(priceChangePercent({ ...MARKET_QUOTES[0], previousClose: 0 })).toBe(0);
  });

  it('calculates a holding using purchase price, not previous close', () => {
    const apple = initialHoldings()[0];
    expect(holdingCost(apple)).toBe(15000);
    expect(holdingValue(apple)).toBe(15525);
    expect(holdingProfitLoss(apple)).toBe(525);
  });

  it('calculates the initial portfolio totals', () => {
    const totals = portfolioTotals(initialHoldings());
    expect(totals.totalValue).toBe(236310);
    expect(totals.totalInvestment).toBe(231500);
    expect(totals.profitLoss).toBe(4810);
    expect(totals.profitLossPercent).toBeCloseTo(2.07775, 4);
  });

  it('returns zero totals and a valid zero percentage for an empty portfolio', () => {
    expect(portfolioTotals([])).toEqual({
      totalValue: 0, totalInvestment: 0, profitLoss: 0, profitLossPercent: 0
    });
  });
});
