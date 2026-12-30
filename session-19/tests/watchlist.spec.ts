import { expect, test } from '@playwright/test';

async function reset(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Reset sample' }).click();
}

test('renders sample prices, volume and dynamic gain/loss styles', async ({ page }) => {
  await reset(page);
  await expect(page.getByRole('heading', { name: 'Market watchlist' })).toBeVisible();
  const apple = page.getByRole('listitem', { name: 'AAPL watched stock' });
  await expect(apple).toContainText('Apple Inc.');
  await expect(apple.getByTestId('stock-price')).toHaveText('$155.25');
  await expect(apple).toContainText('50,000,000');
  await expect(apple.locator('.trend')).toHaveClass(/positive/);
  await expect(apple).toHaveCSS('border-left-color', 'rgb(27, 135, 103)');
  await expect(page.getByRole('listitem', { name: 'TSLA watched stock' }).locator('.trend')).toHaveClass(/negative/);
  await expect(page.getByTestId('watched-count')).toHaveText('4');
  await expect(page.getByTestId('advancing-count')).toHaveText('2');
  await expect(page.getByTestId('declining-count')).toHaveText('2');
});

test('two-way search filters by company or symbol and clears', async ({ page }) => {
  await reset(page);
  const search = page.getByLabel('Search watchlist', { exact: true });
  await search.fill('  ALPHABET ');
  await expect(page.getByRole('listitem', { name: /watched stock$/ })).toHaveCount(1);
  await expect(page.getByRole('listitem', { name: 'GOOGL watched stock' })).toBeVisible();
  await expect(page.getByTestId('result-count')).toHaveText('1 of 4 shown');
  await search.fill('xyz');
  await expect(page.getByRole('heading', { name: 'No matching stocks' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear watchlist search' }).click();
  await expect(search).toHaveValue('');
  await expect(page.getByRole('listitem', { name: /watched stock$/ })).toHaveCount(4);
});

test('adds and removes stocks and prevents duplicate catalog entries', async ({ page }) => {
  await reset(page);
  await page.getByLabel('Find a stock').fill('nvidia');
  await expect(page.getByRole('listitem', { name: /available stock$/ })).toHaveCount(1);
  await page.getByRole('button', { name: 'Add NVDA' }).click();
  await expect(page.getByRole('listitem', { name: 'NVDA watched stock' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add NVDA' })).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('NVDA added');
  await expect(page.getByTestId('watched-count')).toHaveText('5');
  await page.getByRole('button', { name: 'Remove NVDA' }).click();
  await expect(page.getByRole('listitem', { name: 'NVDA watched stock' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add NVDA' })).toBeVisible();
  await expect(page.getByTestId('watched-count')).toHaveText('4');
});

test('empty watchlist is safe and reset restores sample', async ({ page }) => {
  await reset(page);
  for (const symbol of ['AAPL', 'GOOGL', 'MSFT', 'TSLA']) {
    await page.getByRole('button', { name: 'Remove ' + symbol }).click();
  }
  await expect(page.getByRole('heading', { name: 'Your watchlist is empty' })).toBeVisible();
  await expect(page.getByTestId('watched-count')).toHaveText('0');
  await expect(page.getByTestId('advancing-count')).toHaveText('0');
  await expect(page.getByTestId('declining-count')).toHaveText('0');
  await page.getByRole('button', { name: 'Reset sample' }).click();
  await expect(page.getByTestId('watched-count')).toHaveText('4');
});

test('simulated prices update with an active filter; pause and resume work', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => { Math.random = () => 0.99; });
  await page.goto('/');
  await page.getByLabel('Search watchlist').fill('AAPL');
  await expect(page.getByTestId('update-count')).toHaveText('0');
  await page.clock.fastForward(3100);
  await expect(page.getByTestId('update-count')).toHaveText('1');
  await expect(page.getByRole('listitem', { name: /watched stock$/ })).toHaveCount(1);
  await expect(page.getByTestId('stock-price')).toHaveText('$156.77');
  await page.getByRole('button', { name: 'Pause updates' }).click();
  await page.clock.fastForward(6000);
  await expect(page.getByTestId('update-count')).toHaveText('1');
  await page.getByRole('button', { name: 'Resume updates' }).click();
  await page.clock.fastForward(3100);
  await expect(page.getByTestId('update-count')).toHaveText('2');
  await expect(page.getByTestId('stock-price')).not.toHaveText('$156.77');
});

test('close and reopen demonstrate component destruction and initialization', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: 'Add AMZN' }).click();
  await expect(page.getByTestId('watched-count')).toHaveText('5');
  await page.getByRole('button', { name: 'Close watchlist' }).click();
  await expect(page.locator('app-stock-watchlist')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Watchlist closed' })).toBeVisible();
  await page.clock.fastForward(12000);
  await page.getByRole('button', { name: 'Open watchlist' }).click();
  await expect(page.getByTestId('watched-count')).toHaveText('4');
  await expect(page.getByTestId('update-count')).toHaveText('0');
  await page.clock.fastForward(3100);
  await expect(page.getByTestId('update-count')).toHaveText('1');
});

test('keyboard controls can search and add a stock', async ({ page }) => {
  await page.goto('/');

  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('link', { name: 'Skip to content' })
  ).toBeFocused();

  const search = page.getByLabel('Find a stock');
  const clear = page.getByRole('button', {
    name: 'Clear catalog search'
  });
  const add = page.getByRole('button', {
    name: 'Add AMZN'
  });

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

  await expect(
    page.getByRole('listitem', {
      name: 'AMZN watched stock'
    })
  ).toBeVisible();
});

for (const viewport of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 }
]) {
  test('responsive watchlist: ' + viewport.name, async ({ page }) => {
    await page.setViewportSize(viewport);
    await reset(page);
    await expect(page.getByRole('heading', { name: 'Market watchlist' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add AMZN' })).toBeVisible();
    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(noOverflow).toBe(true);
    const columns = await page.locator('.content-grid').evaluate(el =>
      getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length);
    expect(columns).toBe(viewport.width <= 1030 ? 1 : 2);
  });
}
