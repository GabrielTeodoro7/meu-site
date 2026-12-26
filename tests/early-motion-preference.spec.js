const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });

test('saved motion opt-out applies before the deferred experience loads', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gt-motion-pref', 'off'));
  await page.route(/\/cinematic\.js(?:\?|$)/, route => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-gt-motion', 'off', { timeout: 1200 });
  expect(await page.locator('#resenha > .section-head .creator-kicker').evaluate(el =>
    getComputedStyle(el, '::before').animationName)).toBe('none');
});

test('memory cards animate once unless the operating system opts out', async ({ page }) => {
  await page.goto('/#gt-arcade');
  await page.locator('#memory-start').click();
  const card = page.getByRole('group', { name: 'Cartas de memória' }).getByRole('button').first();
  await expect(card).toHaveCSS('animation-name', 'jarvisMemoryIn');
  await expect(card).toHaveCSS('animation-iteration-count', '1');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(card).toHaveCSS('animation-name', 'none');
  await expect(card).toBeVisible();
});

test('the Community keeps its coral accent without moving when requested', async ({ page }) => {
  await page.goto('/');
  const kicker = page.locator('.creator-community > .creator-kicker');
  const accent = () => kicker.evaluate(el => {
    const style = getComputedStyle(el, '::before');
    return { color: style.backgroundColor, animation: style.animationName, duration: style.animationDuration };
  });
  expect(await accent()).toEqual({ color: 'rgb(255, 138, 92)', animation: 'creatorSignalPulse', duration: '1.8s' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await accent()).toEqual({ color: 'rgb(255, 138, 92)', animation: 'none', duration: '0s' });
});
