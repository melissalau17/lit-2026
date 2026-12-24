import { expect, test } from '@playwright/test';

test('initial portfolio shows correct stock cards and P/L', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Your portfolio' })).toBeVisible();
  await expect(page.getByRole('article', { name: /holding$/ })).toHaveCount(4);
  await expect(page.getByTestId('total-value')).toHaveText('$236,310.00');
  await expect(page.getByTestId('total-investment')).toHaveText('$231,500.00');
  await expect(page.getByTestId('total-pnl')).toHaveText('+$4,810.00');

  const apple = page.getByRole('article', { name: 'AAPL holding' });
  await expect(apple).toContainText('Apple Inc.');
  await expect(apple).toContainText('$155.25');
  await expect(apple).toContainText('50,000,000');
  await expect(apple.getByTestId('daily-change')).toHaveClass(/positive/);
  await expect(page.getByRole('article', { name: 'TSLA holding' }).getByTestId('daily-change'))
    .toHaveClass(/negative/);
});

test('add holding then remove it and restore original totals', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Stock', { exact: true }).selectOption('AMZN');
  await page.getByLabel('Shares', { exact: true }).fill('10');
  await page.getByLabel('Purchase price (USD)', { exact: true }).fill('180');
  await page.getByRole('button', { name: 'Add holding' }).click();
  await expect(page.getByRole('article', { name: 'AMZN holding' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('AMZN added');
  await expect(page.getByTestId('total-value')).toHaveText('$238,162.00');
  await expect(page.getByTestId('total-pnl')).toHaveText('+$4,862.00');
  await page.getByRole('button', { name: 'Remove AMZN' }).click();
  await expect(page.getByRole('article', { name: 'AMZN holding' })).toHaveCount(0);
  await expect(page.getByTestId('total-value')).toHaveText('$236,310.00');
});

test('invalid input is rejected without changing portfolio', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add holding' }).click();
  await expect(page.getByRole('alert')).toContainText('Choose a stock');
  await page.getByLabel('Stock', { exact: true }).selectOption('AMZN');
  await page.getByLabel('Shares', { exact: true }).fill('0');
  await page.getByRole('button', { name: 'Add holding' }).click();
  await expect(page.getByRole('alert')).toContainText('whole number');
  await page.getByLabel('Shares', { exact: true }).fill('1');
  await page.getByLabel('Purchase price (USD)', { exact: true }).fill('0');
  await page.getByRole('button', { name: 'Add holding' }).click();
  await expect(page.getByRole('alert')).toContainText('purchase price');
  await expect(page.getByRole('article', { name: /holding$/ })).toHaveCount(4);
  await expect(page.getByTestId('total-value')).toHaveText('$236,310.00');
});

test('all stocks can be removed and the sample restored', async ({ page }) => {
  await page.goto('/');
  for (const symbol of ['AAPL', 'GOOGL', 'MSFT', 'TSLA']) {
    await page.getByRole('button', { name: 'Remove ' + symbol }).click();
  }
  await expect(page.getByRole('heading', { name: 'No holdings yet' })).toBeVisible();
  await expect(page.getByTestId('total-value')).toHaveText('$0.00');
  await expect(page.getByTestId('total-pnl')).toHaveText('$0.00');
  await expect(page.getByTestId('pnl-percent')).toContainText('0.00%');
  await page.getByRole('button', { name: 'Reset sample' }).click();
  await expect(page.getByRole('article', { name: /holding$/ })).toHaveCount(4);
  await expect(page.getByTestId('total-value')).toHaveText('$236,310.00');
});

test('keyboard can access the form and remove a holding', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.getByLabel('Stock', { exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Shares', { exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Purchase price (USD)')).toBeFocused();
  const remove = page.getByRole('button', { name: 'Remove AAPL' });
  await remove.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('article', { name: 'AAPL holding' })).toHaveCount(0);
});

for (const viewport of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 }
]) {
  test('responsive layout: ' + viewport.name, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Your portfolio' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add holding' })).toBeVisible();
    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(noOverflow).toBe(true);
    const columns = await page.locator('.stock-grid').evaluate(el =>
      getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length);
    expect(columns).toBe(viewport.width <= 480 ? 1 : viewport.width <= 1040 ? 2 : 4);
  });
}
