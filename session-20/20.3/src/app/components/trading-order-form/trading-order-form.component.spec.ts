import { describe, expect, it } from 'vitest';
import { TradingOrderFormComponent } from './trading-order-form.component';

describe('TradingOrderFormComponent', () => {
  function aapl(): TradingOrderFormComponent {
    const form = new TradingOrderFormComponent();
    form.symbol = 'AAPL';
    return form;
  }
  it('requires a recognized security', () => {
    const form = new TradingOrderFormComponent();
    expect(form.formValid).toBe(false);
    form.symbol = 'UNKNOWN';
    expect(form.estimatedTotal).toBeNull();
    expect(form.canSubmit).toBe(false);
  });
  it('previews a market order using the reference quote', () => {
    const form = aapl();
    form.quantity = 2;
    expect(form.referencePrice).toBe(155.25);
    expect(form.estimatedTotal).toBe(310.50);
    expect(form.canSubmit).toBe(true);
  });
  it('rejects empty, non-integer, nonpositive, or unsafe quantity', () => {
    const form = aapl();
    for (const quantity of [null, 0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      form.quantity = quantity;
      expect(form.quantityValid).toBe(false);
      expect(form.canSubmit).toBe(false);
    }
  });
  it('requires a valid limit price and uses it for the preview', () => {
    const form = aapl();
    form.changeOrderType('Limit');
    expect(form.canSubmit).toBe(false);
    for (const price of [null, 0, -1, 0.001, NaN, Infinity]) {
      form.limitPrice = price;
      expect(form.canSubmit).toBe(false);
    }
    form.limitPrice = 150;
    form.quantity = 3;
    expect(form.estimatedTotal).toBe(450);
  });
  it('requires a stop price and clears hidden values on order type change', () => {
    const form = aapl();
    form.changeOrderType('Limit');
    form.limitPrice = 150;
    form.changeOrderType('Stop');
    expect(form.limitPrice).toBeNull();
    expect(form.canSubmit).toBe(false);
    form.stopPrice = 160;
    form.quantity = 2;
    expect(form.estimatedTotal).toBe(320);
    form.changeOrderType('Market');
    expect(form.stopPrice).toBeNull();
    expect(form.estimatedTotal).toBe(310.5);
  });
  it('allows a preview but does not record an order in a closed market', () => {
    const form = aapl();
    form.isMarketOpen = false;
    expect(form.formValid).toBe(true);
    expect(form.canSubmit).toBe(false);
    form.placeOrder();
    expect(form.submittedMessage).toBe('');
  });
  it('prefills the selected symbol and side from the portfolio', () => {
    const form = new TradingOrderFormComponent();
    form.prefill = { symbol: 'JNJ', side: 'Sell' };
    form.ngOnInit();
    expect(form.symbol).toBe('JNJ');
    expect(form.side).toBe('Sell');
    expect(form.estimatedTotal).toBe(162.5);
  });
  it('records a local simulated order and clears the confirmation on edit', () => {
    const form = aapl();
    form.quantity = 2;
    form.placeOrder();
    expect(form.submittedMessage).toContain('2 AAPL (Market)');
    expect(form.submittedMessage).toContain('No real order was sent');
    form.onEdit();
    expect(form.submittedMessage).toBe('');
  });
  it('preserves data when changing syntax and resets values on reset', () => {
    const form = aapl();
    form.changeOrderType('Stop');
    form.stopPrice = 160;
    form.syntax = 'traditional';
    expect(form.estimatedTotal).toBe(160);
    form.reset();
    expect(form.symbol).toBe('');
    expect(form.orderType).toBe('Market');
    expect(form.stopPrice).toBeNull();
    expect(form.canSubmit).toBe(false);
  });
});
