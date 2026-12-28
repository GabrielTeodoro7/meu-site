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

test('a carga atrasada do Arcade permite tentar de novo sem registrar duas partidas',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{delete window.IntersectionObserver;});
  await page.clock.install();
  let attempts=0,submodules=0,release;
  const slow=new Promise(resolve=>release=resolve);
  await page.route('**/arcade.js?*',async route=>{
    if(++attempts===1)await slow;
    await route.continue();
  });
  await page.route('**/arcade-reflex.js?*',route=>{submodules++;return route.continue()});
  try{
    await page.goto('/#gt-arcade');
    const start=page.locator('#arcade-start');
    await start.press('Enter');
    await expect.poll(()=>attempts).toBe(1);
    await page.clock.fastForward(8100);
    await expect(page.locator('#arcade-status')).toContainText('tentar novamente',{timeout:1500});
    await expect(start).not.toHaveAttribute('aria-busy','true');
    await expect(start).toBeFocused();
    await start.press('Enter');
    await expect(page.locator('#arcade-target')).toBeFocused();
    const late=page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/arcade.js'));
    release();
    await late;
    await page.clock.fastForward(200);
    expect(attempts).toBe(2);
    expect(submodules).toBe(1);
    await expect(page.locator('#arcade-target')).toBeFocused();
  }finally{release()}
});
