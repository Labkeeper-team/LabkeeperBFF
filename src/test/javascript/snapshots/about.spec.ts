import { expect, test } from '@playwright/test';

test('about page', async ({ page }) => {
  // The page asks browsers to upgrade every request to HTTPS. The local server is plain HTTP.
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    const headers = { ...response.headers() };
    delete headers['content-length'];
    const body = (await response.text())
      .replace(/upgrade-insecure-requests;?\s*/g, '')
      .replace("script-src 'self' 'unsafe-inline'", "script-src 'self' 'unsafe-inline' 'unsafe-eval'");
    await route.fulfill({ response, headers, body });
  });

  await page.goto('/about');
  await expect(page.locator('h1')).toHaveText(/\S/);
  await expect(page.locator('.about-features__item')).toHaveCount(6);
  // The fixed cookie banner would cover the text in the middle of a full-page screenshot.
  // The home page snapshot already shows the banner.
  await expect(page.locator('#cookie-banner')).not.toHaveClass(/hidden/);
  await page.locator('#cookie-decline').click();
  await expect(page.locator('#cookie-banner')).toHaveClass(/hidden/);
  // The logos load lazily, and a full-page screenshot does not scroll to them
  await page.evaluate(async () => {
    const images = [...document.images];
    images.forEach((img) => { img.loading = 'eager'; });
    await Promise.all(images.map((img) => img.complete
      ? null
      : new Promise((done) => { img.addEventListener('load', done); img.addEventListener('error', done); })));
  });
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot('about.png', { fullPage: true });
});
