const { test, expect } = require('@playwright/test');

for (const width of [320, 390, 768, 1440]) {
  test('Lifestyle uses original scenes without moving text at '+width, async ({page}) => {
    await page.setViewportSize({width,height:900});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/');
    const lifestyle=page.locator('#lifestyle');
    await lifestyle.scrollIntoViewIfNeeded();
    await expect.poll(()=>page.locator('link[href*="creator-cut.css"]').evaluate(link=>Boolean(link.sheet))).toBe(true);
    const cards=lifestyle.locator('.life-card');
    await expect(cards).toHaveCount(4);
    const views=['training','combat','gaming','football'];
    for(let i=0;i<views.length;i++){
      const card=cards.nth(i);
      await expect(card.locator('h3')).toBeVisible();
      await expect(card.locator('p')).toBeVisible();
      await expect(card.locator('.life-symbol')).toBeHidden();
      await expect(card).toHaveCSS('animation-name','none');
      const image=await card.evaluate(el=>getComputedStyle(el,'::before').backgroundImage);
      expect(image).toContain('gt-life-scenes.svg#'+views[i]);
      const loaded=await card.evaluate(async el=>{
        const url=getComputedStyle(el,'::before').backgroundImage.match(/^url\("?(.*?)"?\)$/)?.[1];
        if(!url)return false;
        const img=new Image();
        img.src=url;
        try{await img.decode();return img.naturalWidth>0;}catch{return false;}
      });
      expect(loaded).toBe(true);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    const columns=await lifestyle.locator('.lifestyle-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(columns).toBe(width<=600?1:2);
  });
}
