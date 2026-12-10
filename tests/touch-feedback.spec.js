const { test, expect } = require('@playwright/test');

test('mobile touch feedback stays on all Creator sections and respects reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto('/');
    await page.locator('.creator-filters .btn').first().waitFor();
    for (const selector of ['.creator-header .btn', '.hero-actions .btn', '.creator-controls .btn',
      '#live-links .btn', '.creator-filters .btn', '.creator-community .btn', '.arcade-info .btn',
      '.memory-actions .btn', '.arcade-arena .arcade-target']) {
      const style = await page.locator(selector).first().evaluate(el => {
        const { webkitTapHighlightColor, transitionDuration } = getComputedStyle(el);
        return { webkitTapHighlightColor, transitionDuration };
      });
      expect(style.webkitTapHighlightColor, selector).toBe('rgba(0, 0, 0, 0)');
      expect(style.transitionDuration, selector).toBe('0s');
    }
  } finally { await context.close(); }
});

test('the wide-screen motion sheet does not load for phones before resizing', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const sheet = page.locator('link[href^="desktop-motion.css"]');
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(sheet).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(sheet).toHaveCount(1);
  await expect.poll(() => sheet.evaluate(link => Boolean(link.sheet))).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.lifestyle-grid .life-card').first()).toHaveCSS('animation-name', 'r43-enter');
  await expect(page.locator('.arcade-arena')).toHaveCSS('animation-name', 'r43-enter');
  await expect(page.locator('#gt-memory .memory-actions')).toHaveCSS('animation-name', 'r43-enter');
  for (const selector of ['#conteudo .section-head', '#parcerias .gt-partners', '.creator-pro']) {
    await expect(page.locator(selector)).toHaveCSS('animation-name', 'r43-enter');
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.arcade-arena')).toHaveCSS('animation-name', 'none');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.arcade-arena')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.creator-hero-copy')).toHaveCSS('animation-name', 'none');
});

test('the Creator ribbon keeps its mobile style and respects reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const ribbon=page.locator('.gt-kinetic');
  await expect(ribbon).toHaveAttribute('aria-hidden','true');
  await expect(ribbon).toBeVisible();
  await expect(ribbon).toHaveCSS('overflow','hidden');
  await expect(ribbon).toHaveCSS('background-image',/rgb\(41, 233, 253\)/);
  await expect(ribbon.locator('.gt-kinetic-row--solid')).toHaveCSS('animation-name','gtKineticLeft');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(ribbon.locator('.gt-kinetic-row--solid')).toHaveCSS('animation-name','none');
});

test('Studio desktop motion respects reduced motion without credentials', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/admin.html');
  await expect(page.locator('.studio-head')).toHaveCSS('animation-name','studio-enter');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.studio-head')).toHaveCSS('animation-name','none');
});

test('the unscheduled live indicator animates only with motion allowed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/creator.json', route => route.fulfill({ json: { channels: {}, videos: [] } }));
  await page.goto('/');
  const status=page.locator('.live-status');
  await expect(status).toHaveAttribute('data-live-phase','unknown');
  const animation=()=>status.evaluate(el=>getComputedStyle(el,'::before').animationName);
  await expect.poll(animation).toBe('liveStandby');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(animation).toBe('none');
});

test('section markers retain their shapes and underline after sharing CSS rules', async ({ page }) => {
  await page.goto('/');
  const shape = (selector, pseudo) => page.locator(selector).evaluate((el, part) => {
    const css = getComputedStyle(el, part);
    return { width:css.width, radius:css.borderTopLeftRadius };
  }, pseudo);
  expect(await shape('#fe .creator-kicker', '::before')).toEqual({ width:'8px', radius:'50%' });
  expect(await shape('#gt-memory .creator-kicker', '::before')).toEqual({ width:'8px', radius:'2px' });
  expect(await shape('#parcerias-title', '::after')).toEqual({ width:'72px', radius:'4px' });
});
