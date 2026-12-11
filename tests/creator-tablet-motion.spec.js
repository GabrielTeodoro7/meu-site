const {test,expect}=require('@playwright/test');

for(const width of [390,767,768,1023,1280]){
  test('Creator top starts visible without an entrance delay at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/');
    const wideSheet=page.locator('link[href^="desktop-motion.css"]');
    if(width>=701)await expect.poll(()=>wideSheet.evaluate(link=>Boolean(link.sheet))).toBe(true);
    for(const selector of ['.creator-header','.creator-hero-copy','.creator-hero-copy h1','.creator-hero-copy .hero-actions','.creator-controls']){
      await expect(page.locator(selector)).toHaveCSS('animation-name','none',{timeout:1000});
      await expect(page.locator(selector)).toHaveCSS('opacity','1',{timeout:1000});
    }
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link',{name:'Pular para conteúdo'})).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link',{name:/Acompanhar as lives/})).toBeFocused();
  });
}
