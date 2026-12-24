import { expect, test } from '@playwright/test';

test('dashboard shows totals and four reusable stock cards', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Dashboard', exact: true }).click();
  // Reset stops the quote stream and restores deterministic figures.
  await page.getByRole('button', { name: 'Reset simulation' }).click();
  await expect(page.getByRole('heading', { name: 'Trading dashboard', exact: true })).toBeVisible();
  await expect(page.getByRole('article', { name: /holding$/ })).toHaveCount(4);
  await expect(page.getByTestId('dashboard-value')).toHaveText('$236,310.00');
  await expect(page.getByTestId('dashboard-investment')).toHaveText('$231,500.00');
  await expect(page.getByTestId('dashboard-pnl')).toHaveText('+$4,810.00');
});

test('stock details show the selected holding and can be closed', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Dashboard', exact: true }).click();
  await page.getByRole('button', { name: 'Reset simulation' }).click();
  const details = page.getByRole('button', { name: 'View AAPL details' });
  await details.focus();
  await page.keyboard.press('Enter');
  await expect(details).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'AAPL — Apple Inc.' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'AAPL — Apple Inc.' })).toBeFocused();
  await expect(page.getByTestId('selected-current-price')).toHaveText('$155.25');
  await expect(page.getByTestId('selected-pnl')).toHaveText('+$525.00');
  await page.getByRole('button', { name: 'Close position details' }).click();
  await expect(page.getByRole('heading', { name: 'AAPL — Apple Inc.' })).toHaveCount(0);
  await expect(details).toHaveAttribute('aria-pressed', 'false');
  await expect(details).toBeFocused();
});

test('simulated feed starts, updates, pauses and resumes', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: 'Dashboard', exact: true }).click();
  await expect(page.getByText('Simulation running')).toBeVisible();
  await expect(page.getByTestId('update-count')).toHaveText('0');
  await page.clock.fastForward(3100);
  await expect(page.getByTestId('update-count')).toHaveText('1');
  await page.getByRole('button', { name: 'Pause updates' }).click();
  await expect(page.getByText('Simulation paused')).toBeVisible();
  await page.clock.fastForward(6000);
  await expect(page.getByTestId('update-count')).toHaveText('1');
  await page.getByRole('button', { name: 'Resume updates' }).click();
  await page.clock.fastForward(3100);
  await expect(page.getByTestId('update-count')).toHaveText('2');
  await page.getByRole('button', { name: 'Reset simulation' }).click();
  await expect(page.getByTestId('update-count')).toHaveText('0');
  await expect(page.getByTestId('dashboard-value')).toHaveText('$236,310.00');
});

test('switching exercises retains portfolio edits and destroys dashboard view', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Remove AAPL' }).click();
  await expect(page.getByTestId('total-value')).toHaveText('$220,785.00');
  await page.getByRole('button', { name: 'Dashboard', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Trading dashboard', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Portfolio', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your portfolio', exact: true })).toBeVisible();
  await expect(page.getByTestId('total-value')).toHaveText('$220,785.00');
  await expect(page.locator('app-trading-dashboard')).toHaveCount(0);
  await expect(page.getByRole('article', { name: /holding$/ })).toHaveCount(3);
});

for (const viewport of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 }
]) {
  test('dashboard responsive: ' + viewport.name, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.getByRole('button', { name: 'Dashboard', exact: true }).click();
    await page.getByRole('button', { name: 'Reset simulation' }).click();
    await page.getByRole('button', { name: 'View AAPL details' }).click();
    await expect(page.getByRole('heading', { name: 'AAPL — Apple Inc.' })).toBeVisible();
    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(noOverflow).toBe(true);
    const columns = await page.locator('app-trading-dashboard .stock-grid').evaluate(el =>
      getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length);
    expect(columns).toBe(viewport.width <= 480 ? 1 : viewport.width <= 1040 ? 2 : 4);
  });
}
