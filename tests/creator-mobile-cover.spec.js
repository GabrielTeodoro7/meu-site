const {test,expect}=require('@playwright/test');

for(const width of [320,390]){
  test('Creator keeps the mobile cover compact at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:width===320?640:844});
    await page.goto('/');
    const stage=page.locator('#creator-stage'), logo=stage.locator('.stage-logo'), label=stage.locator('.stage-bottom');
    await expect(stage).toBeVisible();
    const cover=await stage.boundingBox(), mark=await logo.boundingBox(), caption=await label.boundingBox();
    expect(cover.height).toBeLessThanOrEqual(104);
    expect(mark.x+mark.width).toBeLessThan(caption.x);
    expect(caption.x+caption.width).toBeLessThan(cover.x+cover.width);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    const open=page.getByRole('button',{name:'Personalizar experiência'});
    await expect(open).toBeVisible();
    expect((await open.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await open.focus();
    await open.press('Enter');
    await expect(page.getByRole('dialog',{name:'Personalizar experiência'})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
  });
}

test('Creator keeps the larger cover arrangement on desktop',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await page.goto('/');
  const stage=page.locator('#creator-stage'), logo=stage.locator('.stage-logo'), label=stage.locator('.stage-bottom');
  const cover=await stage.boundingBox(), mark=await logo.boundingBox(), caption=await label.boundingBox();
  expect(cover.height).toBeGreaterThan(172);
  expect(mark.y+mark.height).toBeLessThan(caption.y);
});
