import { expect, test, Page } from '@playwright/test';

async function start(page: Page) { await page.goto('/'); }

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


test('market status conditionally hides and restores actions', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Close market' }).click();
  await expect(page.getByRole('button', { name: 'Buy AAPL' })).toHaveCount(0);
  await expect(page.getByText('Market closed', {exact:true}).first()).toBeVisible();
  await page.getByRole('button', { name: 'Open market' }).click();
  await expect(page.getByRole('button', { name: 'Buy AAPL' })).toBeVisible();
});

test('buy and sell events show local feedback without changing holdings', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Sell MSFT' }).click();
  await expect(page.getByRole('status')).toContainText('Simulated sell action selected for MSFT');
  await page.getByRole('button', { name: 'Buy AAPL' }).click();
  await expect(page.getByRole('status')).toContainText('Simulated buy action selected for AAPL');
  await expect(page.getByTestId('total-value')).toHaveText('$255,443.75');
  await page.getByRole('button', { name: 'Close market' }).click();
  await expect(page.getByRole('status')).toHaveCount(0);
});

for (const viewport of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 }
]) {
  test(`responsive view: ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await start(page);
    await expect(page.getByRole('heading', { name: 'Portfolio dashboard', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
