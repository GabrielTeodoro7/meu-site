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

for (const width of [320,390,1280]) {
  test('Creator masthead stays readable and still at ' + width, async ({ page }) => {
    await page.setViewportSize({width,height:844});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/');
    const stage=page.locator('#creator-stage');
    await expect(stage).toBeVisible();
    await expect(stage).toContainText('JOGOS / RESENHA / VIDA REAL');
    await expect(stage).toHaveCSS('animation-name','none');
    await expect(stage.locator('.stage-logo')).toHaveCSS('animation-name','none');
    await expect(stage).toHaveCSS('transform','none');
    await stage.hover();
    await expect(stage.locator('.stage-logo')).toHaveCSS('transform','none');
    await expect(page.locator('.gt-kinetic,.stage-orbit')).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Ver abertura cinematográfica'})).toBeVisible();
    await expect(page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    if (width < 400) expect((await stage.boundingBox()).height).toBeLessThan(205);
  });
}

test('Studio editor and publication list are readable without waiting for motion', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/admin.html', {waitUntil:'domcontentloaded'});
  const content=page.locator('.studio-head,.studio-editor,.studio-preview,.studio-library');
  await expect(content).toHaveCount(5);
  const styles=await content.evaluateAll(nodes=>nodes.map(node=>{
    const style=getComputedStyle(node);
    return [style.opacity,style.animationName];
  }));
  expect(styles).toEqual(Array.from({length:5},()=>['1','none']));
  const title=page.getByRole('textbox',{name:'Título do post'});
  await title.press('Tab');
  await expect(page.getByLabel('Data',{exact:true})).toBeFocused();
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

test('Creator stage renders its original vector scenery without a continuous animation', async ({page}) => {
  for (const width of [320,390,1280]) {
    await page.setViewportSize({width,height:844});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/');
    const stage=page.locator('#creator-stage');
    await expect(stage).toBeVisible();
    const background=await stage.evaluate(el=>getComputedStyle(el).backgroundImage);
    expect(background).toContain('data:image/svg+xml');
    await expect(stage).toHaveCSS('animation-name','none');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
});
