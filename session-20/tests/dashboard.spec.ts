import { expect, test, Page } from '@playwright/test';

async function start(page: Page, view: 'Portfolio' | 'Watchlist' | 'Order ticket' = 'Portfolio') {
  await page.goto('/');
  if (view !== 'Portfolio') await page.getByRole('navigation', { name: 'Trading navigation' }).getByRole('button', { name: view, exact: true }).click();
}
async function resetWatchlist(page: Page) {
  await start(page, 'Watchlist');
  await page.getByRole('button', { name: 'Reset sample' }).click();
}
async function selectSecurity(page: Page, symbol: string) {
  await page.getByLabel('Security', { exact: true }).selectOption(symbol);
}

test('portfolio totals, dynamic styling and allocation', async ({ page }) => {
  await start(page);
  await expect(page.getByRole('heading', { name: 'Portfolio dashboard' })).toBeVisible();
  await expect(page.getByTestId('total-value')).toHaveText('$255,443.75');
  await expect(page.getByTestId('total-pl')).toHaveText('+$1,243.75');
  await expect(page.getByRole('listitem', { name: /position$/ })).toHaveCount(5);
  const apple = page.getByRole('listitem', { name: 'AAPL position' });
  await expect(apple).toHaveClass(/positive/);
  await expect(apple.getByTestId('position-pl')).toHaveText('+$1,462.50');
  await expect(page.getByRole('listitem', { name: 'GOOGL position' })).toHaveClass(/negative/);
  await expect(page.getByRole('img', { name: 'Portfolio value by sector' })).toBeVisible();
});

test('filters combine and do not change totals; clear resets them', async ({ page }) => {
  await start(page);
  await page.getByLabel('Sector', { exact: true }).selectOption('Technology');
  await page.getByLabel('Profitable only').check();
  await expect(page.getByTestId('filtered-count')).toHaveText('2 of 5 positions shown');
  await page.getByLabel('Search positions').fill('  MICROSOFT  ');
  await expect(page.getByRole('listitem', { name: 'MSFT position' })).toBeVisible();
  await expect(page.getByTestId('filtered-count')).toHaveText('1 of 5 positions shown');
  await expect(page.getByTestId('total-value')).toHaveText('$255,443.75');
  await page.getByLabel('Search positions').fill('missing');
  await expect(page.getByRole('heading', { name: 'No positions match your filters' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.getByTestId('filtered-count')).toHaveText('5 of 5 positions shown');
});

test('market status conditionally renders actions and prevents closed-market submission', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Close market' }).click();
  await expect(page.getByRole('button', { name: 'Buy AAPL' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Order ticket', exact: true }).click();
  await selectSecurity(page, 'AAPL');
  await expect(page.getByTestId('estimated-total')).toHaveText('$155.25');
  await expect(page.getByRole('button', { name: 'Record simulated order' })).toBeDisabled();
  await page.getByRole('button', { name: 'Portfolio', exact: true }).click();
  await page.getByRole('button', { name: 'Open market' }).click();
  await expect(page.getByRole('button', { name: 'Buy AAPL' })).toBeVisible();
});

test('portfolio action opens a prefilled order ticket', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Sell MSFT' }).click();
  await expect(page.getByRole('heading', { name: 'Order ticket' })).toBeVisible();
  await expect(page.getByLabel('Security', { exact: true })).toHaveValue('MSFT');
  await expect(page.getByRole('radio', { name: 'Sell' })).toBeChecked();
  await expect(page.getByTestId('estimated-total')).toHaveText('$310.50');
});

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
  await start(page, 'Watchlist');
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
  await page.getByRole('button', { name: 'Portfolio', exact: true }).click();
  await expect(page.locator('app-stock-watchlist')).toHaveCount(0);
});

test('market order validates quantity and previews local simulated submission', async ({ page }) => {
  await start(page, 'Order ticket');
  const submit = page.getByRole('button', { name: 'Record simulated order' });
  await expect(submit).toBeDisabled();
  await selectSecurity(page, 'AAPL');
  await page.getByLabel('Quantity (shares)').fill('0');
  await expect(page.getByText('Quantity must be a whole number of at least 1.')).toBeVisible();
  await expect(submit).toBeDisabled();
  await page.getByLabel('Quantity (shares)').fill('1.5');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Quantity (shares)').fill('2');
  await expect(page.getByTestId('estimated-total')).toHaveText('$310.50');
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByRole('status')).toContainText('2 AAPL (Market)');
  await page.getByLabel('Quantity (shares)').fill('3');
  await expect(page.getByRole('status')).toHaveCount(0);
});

for (const syntax of ['modern','traditional']) {
  test(`limit and stop order conditional fields and validation: ${syntax}`, async ({ page }) => {
    await start(page, 'Order ticket');
    await selectSecurity(page, 'AAPL');
    await page.getByLabel('Template syntax').selectOption(syntax);
    await page.getByLabel('Quantity (shares)').fill('2');
    await page.getByLabel('Order type', { exact: true }).selectOption('Limit');
    await expect(page.getByLabel('Limit price (USD)')).toBeVisible();
    await expect(page.getByLabel('Stop price (USD)')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Record simulated order' })).toBeDisabled();
    await page.getByLabel('Limit price (USD)').fill('-10');
    await expect(page.getByText('Enter a limit price of at least $0.01.')).toBeVisible();
    await page.getByLabel('Limit price (USD)').fill('150');
    await expect(page.getByTestId('estimated-total')).toHaveText('$300.00');
    await page.getByLabel('Order type', { exact: true }).selectOption('Stop');
    await expect(page.getByLabel('Limit price (USD)')).toHaveCount(0);
    await expect(page.getByLabel('Stop price (USD)')).toBeVisible();
    await expect(page.getByTestId('estimated-total')).toHaveText('—');
    await page.getByLabel('Stop price (USD)').fill('160');
    await expect(page.getByTestId('estimated-total')).toHaveText('$320.00');
    await page.getByLabel('Template syntax').selectOption(syntax === 'modern' ? 'traditional' : 'modern');
    await expect(page.getByTestId('estimated-total')).toHaveText('$320.00');
    await expect(page.getByLabel('Stop price (USD)')).toHaveValue('160');
    await page.getByRole('button', { name: 'Record simulated order' }).click();
    await expect(page.getByRole('status')).toContainText('2 AAPL (Stop)');
    await page.getByRole('button', { name: 'Reset form' }).click();
    await expect(page.getByLabel('Security', { exact: true })).toHaveValue('');
    await expect(page.getByLabel('Order type', { exact: true })).toHaveValue('Market');
  });
}

test('keyboard users can navigate the watchlist search and add controls', async ({ page }) => {
  await start(page, 'Watchlist');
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
  test(`all three views are responsive: ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await start(page);
    for (const [view, heading] of [['Portfolio', 'Portfolio dashboard'], ['Watchlist', 'Market watchlist'], ['Order ticket', 'Order ticket']]) {
      await page.getByRole('navigation', { name: 'Trading navigation' }).getByRole('button', { name: view, exact: true }).click();
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });
}
