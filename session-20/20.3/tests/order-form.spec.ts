import { expect, test, Page } from '@playwright/test';

async function start(page: Page) { await page.goto('/'); }

async function selectSecurity(page: Page, symbol: string) {
  await page.getByLabel('Security', { exact: true }).selectOption(symbol);
}

test('market order validates quantity and previews local simulated submission', async ({ page }) => {
  await start(page);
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
    await start(page);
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


test('closed market disables valid submissions and reopening enables them', async ({ page }) => {
  await start(page);
  await selectSecurity(page, 'AAPL');
  await expect(page.getByTestId('estimated-total')).toHaveText('$155.25');
  const submit = page.getByRole('button', { name: 'Record simulated order' });
  await expect(submit).toBeEnabled();
  await page.getByRole('button', { name: 'Close market' }).click();
  await expect(submit).toBeDisabled();
  await expect(page.getByText(/The simulated market is closed/)).toBeVisible();
  await page.getByRole('button', { name: 'Open market' }).click();
  await expect(submit).toBeEnabled();
});

for (const viewport of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 }
]) {
  test(`responsive view: ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await start(page);
    await expect(page.getByRole('heading', { name: 'Order ticket', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
