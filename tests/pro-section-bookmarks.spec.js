const { test, expect } = require('@playwright/test');

for (const [section, width, height] of [['resenha', 320, 640], ['conquistas', 390, 844], ['conquistas', 1280, 800]]) {
  test('direct Pro '+section+' link shows and focuses its title at '+width+'px', async ({ page }) => {
    await page.setViewportSize({width,height});
    await page.route('**/posts.json', route => route.fulfill({json:[]}));
    await page.goto('/pro.html#'+section);
    const heading = page.locator('#panel-'+section).getByRole('heading',{level:2});
    await expect(heading).toBeInViewport({ratio:1,timeout:1300});
    await expect(heading).toBeFocused();
    const bounds = await heading.boundingBox();
    const header = await page.getByRole('banner').boundingBox();
    expect(bounds.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    if(section==='resenha'){
      await page.keyboard.press('Tab');
      await expect(page.locator('#panel-resenha').getByRole('searchbox')).toBeFocused();
    }
  });
}
