const {test,expect}=require('@playwright/test');
test('Arcade keeps touch feedback on Creator without loading the Studio stylesheet',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  const requested=[];
  page.on('request',r=>requested.push(new URL(r.url()).pathname));
  await page.goto('/#arcade');
  const start=page.locator('#arcade-start');
  await expect(start).toHaveCSS('-webkit-tap-highlight-color','rgba(0, 0, 0, 0)');
  const target=page.locator('.arcade-target').first();
  await expect(target).toHaveCSS('transition-property',/transform/);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(target).toHaveCSS('transition-property','none');
  expect(requested).not.toContain('/studio.css');
});
test('Studio keeps its narrow single-column layout and touch response',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/admin.html');
  await expect(page.locator('.studio-grid')).toHaveCSS('grid-template-columns',/^\d+(?:\.\d+)?px$/);
  await expect(page.locator('#theme-toggle')).toHaveCSS('-webkit-tap-highlight-color','rgba(0, 0, 0, 0)');
  await expect(page.locator('#theme-toggle')).toHaveCSS('transition-property','none');
});
