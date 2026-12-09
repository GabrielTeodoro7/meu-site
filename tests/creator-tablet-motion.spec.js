const {test,expect}=require('@playwright/test');
async function entrance(page){
  return page.locator('.creator-header').evaluate(e=>getComputedStyle(e).animationName);
}
for(const [width,animation] of [[767,'none'],[768,'jarvisEnter'],[1023,'jarvisEnter'],[1024,'jarvisEnter']]){
  test('creator entrance at '+width+'px respects motion preference',async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/');
    expect(await entrance(page)).toBe(animation);
    await page.emulateMedia({reducedMotion:'reduce'});
    expect(await entrance(page)).toBe('none');
  });
}
test('the site switch also suppresses the shared tablet entrance',async({page})=>{
  await page.setViewportSize({width:900,height:900});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  expect(await entrance(page)).toBe('jarvisEnter');
  await page.evaluate(()=>{document.documentElement.dataset.gtMotion='off'});
  expect(await entrance(page)).toBe('none');
  expect(await page.locator('.creator-controls').evaluate(e=>getComputedStyle(e).animationName)).toBe('none');
});
