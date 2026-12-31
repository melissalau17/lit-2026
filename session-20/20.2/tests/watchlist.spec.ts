import { expect, test, Page } from '@playwright/test';

async function start(page: Page) { await page.goto('/'); }

async function resetWatchlist(page: Page) {
  await start(page);
  await page.getByRole('button', { name: 'Reset sample' }).click();
}

test('watchlist sorting and add/remove work in both template syntaxes', async ({ page }) => {
  await resetWatchlist(page);
  const row = page.getByRole('listitem', { name: /watched stock$/ });
  await page.getByLabel('Sort by', { exact: true }).selectOption('price');
  await expect(row.first()).toHaveAttribute('aria-label', 'GOOGL watched stock');
  await page.getByRole('button', { name: 'Add AMZN' }).click();
  await expect(row.first()).toHaveAttribute('aria-label', 'AMZN watched stock');
  await expect(page.getByRole('button', { name: 'Add AMZN' })).toHaveCount(0);
  await page.getByLabel('Template syntax').selectOption('traditional');
  await expect(row.first()).toHaveAttribute('aria-label', 'AMZN watched stock');
  await expect(page.getByTestId('watched-count')).toHaveText('5');
  await page.getByRole('button', { name: 'Remove AMZN' }).click();
  await expect(row.first()).toHaveAttribute('aria-label', 'GOOGL watched stock');
  await page.getByLabel('Template syntax').selectOption('modern');
  await expect(page.getByTestId('watched-count')).toHaveText('4');
  await expect(row).toHaveCount(4);
});

test('watchlist search and empty states in both loop implementations', async ({ page }) => {
  await resetWatchlist(page);
  const search = page.getByLabel('Search watchlist', { exact: true });
  await search.fill('alphabet');
  await expect(page.getByRole('listitem', { name: /watched stock$/ })).toHaveCount(1);
  await expect(page.getByRole('listitem', { name: 'GOOGL watched stock' })).toBeVisible();
  await search.fill('no-match');
  await expect(page.getByRole('heading', { name: 'No matching stocks' })).toBeVisible();
  await page.getByLabel('Template syntax').selectOption('traditional');
  await expect(page.getByRole('heading', { name: 'No matching stocks' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear watchlist search' }).click();
  await expect(page.getByRole('listitem', { name: /watched stock$/ })).toHaveCount(4);
});

test('watchlist updates while filtered; switching syntax does not restart the timer', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => { Math.random = () => 0.99; });
  await start(page);
  await page.getByLabel('Search watchlist').fill('AAPL');
  await expect(page.getByTestId('update-count')).toHaveText('0');
  await page.clock.fastForward(3100);
  await expect(page.getByTestId('stock-price')).toHaveText('$156.77');
  await page.getByLabel('Template syntax').selectOption('traditional');
  await expect(page.getByTestId('update-count')).toHaveText('1');
  await page.clock.fastForward(3100);
  await expect(page.getByTestId('update-count')).toHaveText('2');
  await page.getByRole('button', { name: 'Pause updates' }).click();
  await page.clock.fastForward(6000);
  await expect(page.getByTestId('update-count')).toHaveText('2');
  await page.getByRole('button', { name: 'Resume updates' }).click();
  await page.clock.fastForward(3100);
  await expect(page.getByTestId('update-count')).toHaveText('3');
  await page.getByRole('button', { name: 'Close watchlist', exact: true }).click();
  await expect(page.locator('app-stock-watchlist')).toHaveCount(0);
  await page.clock.fastForward(6000);
  await page.getByRole('button', { name: 'Open watchlist', exact: true }).click();
  await expect(page.getByTestId('update-count')).toHaveText('0');
  await expect(page.getByTestId('watched-count')).toHaveText('4');
});

test('keyboard users can navigate the watchlist search and add controls', async ({ page }) => {
  await start(page);
  const search = page.getByLabel('Find a stock');
  const clear = page.getByRole('button', { name: 'Clear catalog search' });
  const add = page.getByRole('button', { name: 'Add AMZN' });
  await search.focus();
  await page.keyboard.type('AMZN');
  await expect(search).toHaveValue('AMZN');
  await expect(clear).toBeVisible();
  await expect(add).toBeVisible();
  await search.press('Tab');
  await expect(clear).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(add).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listitem', { name: 'AMZN watched stock' })).toBeVisible();
});


for (const viewport of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 }
]) {
  test(`responsive view: ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await start(page);
    await expect(page.getByRole('heading', { name: 'Market watchlist', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
