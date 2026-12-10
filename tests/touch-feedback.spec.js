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
