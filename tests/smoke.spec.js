const { test, expect } = require('@playwright/test');

async function collectConsoleErrors(page) {
  const errors = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  return errors;
}

async function dismissHowto(page) {
  const howto = page.locator('#howto');
  if (await howto.isVisible()) {
    await page.locator('#btnSkipHow').click();
    await expect(howto).toBeHidden();
  }
}

test('starts a morning and fires a shot', async ({ page }) => {
  const errors = await collectConsoleErrors(page);
  await page.goto('/?test');
  await expect(page.locator('#btnStart')).toBeVisible();
  await expect(page.locator('canvas.game')).toBeVisible();

  await page.locator('#btnStart').click();
  await dismissHowto(page);

  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#btnAim')).toBeVisible();
  await expect(page.locator('#btnPause')).toBeVisible();

  const aimBox = await page.locator('#btnAim').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  expect(aimBox).toBeTruthy();
  expect(aimBox.width).toBeGreaterThanOrEqual(44);
  expect(aimBox.height).toBeGreaterThanOrEqual(44);
  expect(aimBox.y).toBeGreaterThanOrEqual(0);
  expect(aimBox.y + aimBox.height).toBeLessThanOrEqual(page.viewportSize().height + 1);

  await page.locator('#btnAim').click();
  await expect(page.locator('#btnShoot')).toBeVisible();

  const shootBox = await page.locator('#btnShoot').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  expect(shootBox).toBeTruthy();
  expect(shootBox.width).toBeGreaterThanOrEqual(44);
  expect(shootBox.height).toBeGreaterThanOrEqual(44);
  expect(shootBox.y).toBeGreaterThanOrEqual(0);
  expect(shootBox.y + shootBox.height).toBeLessThanOrEqual(page.viewportSize().height + 1);

  const before = await page.evaluate(() => window.__MMTEST.G.shotsFired);
  await page.locator('#btnShoot').click();
  await page.waitForTimeout(200);
  const after = await page.evaluate(() => window.__MMTEST.G.shotsFired);
  expect(after).toBeGreaterThan(before);

  expect(errors, errors.join('\n')).toEqual([]);
});

test('how-to is skippable and pause resume works', async ({ page }) => {
  const errors = await collectConsoleErrors(page);
  await page.goto('/');
  await page.locator('#btnHowTitle').click();
  await expect(page.locator('#howto')).toBeVisible();
  await page.locator('#btnSkipHow').click();
  await expect(page.locator('#howto')).toBeHidden();

  await page.locator('#btnStart').click();
  await dismissHowto(page);
  await page.locator('#btnPause').click();
  await expect(page.locator('#pause')).toBeVisible();
  await page.locator('#btnResume').click();
  await expect(page.locator('#pause')).toBeHidden();
  expect(errors, errors.join('\n')).toEqual([]);
});
