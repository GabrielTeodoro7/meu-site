const {test,expect}=require('@playwright/test');

test('the first action loads the Arcade without IntersectionObserver and can retry',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{delete window.IntersectionObserver;});
  let attempts=0;
  await page.route('**/arcade.js?*',route=>++attempts===1?route.abort():route.continue());
  await page.goto('/#gt-arcade');
  expect(attempts).toBe(0);
  const start=page.locator('#arcade-start');
  await start.press('Enter');
  await expect(page.locator('#arcade-status')).toContainText('tentar novamente');
  await expect(start).toBeFocused();
  await expect(start).not.toHaveAttribute('aria-busy','true');
  await start.press('Enter');
  await expect(page.locator('#arcade-target')).toBeFocused();
  expect(attempts).toBe(2);
});
