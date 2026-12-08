const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });

test('saved motion opt-out applies before the deferred experience loads', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gt-motion-pref', 'off'));
  await page.route(/\/cinematic\.js(?:\?|$)/, route => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-gt-motion', 'off', { timeout: 1200 });
  await expect(page.locator('#arcade-start')).toHaveCSS('animation-name', 'none');
  expect(await page.locator('#resenha > .section-head .creator-kicker').evaluate(el =>
    getComputedStyle(el, '::before').animationName)).toBe('none');
});

test('the Arcade can still animate until the operating system opts out', async ({ page }) => {
  await page.goto('/#gt-arcade');
  await expect(page.locator('#arcade-start')).toHaveCSS('animation-name', 'jarvisBtn');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#arcade-start')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('#arcade-start')).toBeVisible();
});

test('the Community keeps its coral accent without moving when requested', async ({ page }) => {
  await page.goto('/');
  const kicker = page.locator('.creator-community > .creator-kicker');
  const accent = () => kicker.evaluate(el => {
    const style = getComputedStyle(el, '::before');
    return { color: style.backgroundColor, animation: style.animationName };
  });
  expect(await accent()).toEqual({ color: 'rgb(255, 138, 92)', animation: 'jarvisCommunityPing' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await accent()).toEqual({ color: 'rgb(255, 138, 92)', animation: 'none' });
});
