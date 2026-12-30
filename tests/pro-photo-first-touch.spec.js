const {test,expect}=require('@playwright/test');
for(const cancelado of [false,true])test('toque '+(cancelado?'cancelado':'concluído')+' no contraste durante a chegada das fotos no tablet',async({browser})=>{
  const context=await browser.newContext({isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:768,height:640}});
  const page=await context.newPage(),cdp=await context.newCDPSession(page);
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  let release,arrived;
  const gate=new Promise(r=>release=r),requested=new Promise(r=>arrived=r);
  await page.route('**/assets/pro/fotos.css?*',async r=>{arrived();await gate;await r.continue()});
  try{
    await page.goto('/pro.html#projeto-aprimore',{waitUntil:'domcontentloaded'});
    await requested;
    const button=page.locator('.aprimore .simulate');
    await button.scrollIntoViewIfNeeded();
    const box=await button.boundingBox(),x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
    expect(await page.evaluate(({x,y})=>Boolean(document.elementFromPoint(x,y)?.closest('.simulate')),{x,y})).toBe(true);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    release();
    await page.waitForFunction(()=>[...document.styleSheets].some(s=>s.href?.includes('/assets/pro/fotos.css?')));
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await cdp.send('Input.dispatchTouchEvent',{type:cancelado?'touchCancel':'touchEnd',touchPoints:[]});
    await expect(page.locator('.capa')).toHaveCount(4);
    await expect.poll(()=>page.locator('.capa').first().evaluate(e=>e.getBoundingClientRect().height)).toBeGreaterThan(300);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    if(cancelado){
      await expect(button).toHaveText('Ativar alto contraste');
      await expect(page.getByRole('switch',{name:'Alto contraste'})).not.toBeChecked();
    }else{
      await expect(button).toHaveText('Reiniciar',{timeout:2000});
      await expect(page.getByRole('switch',{name:'Alto contraste'})).toBeChecked();
      await expect(button).toBeInViewport();
    }
  }finally{release();await context.close()}
});

// Uma nova ação de rolagem deve interromper imediatamente a preservação.
test('rolagem voluntária libera a posição preservada após montar as fotos',async({page})=>{
  await page.setViewportSize({width:390,height:640});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  let release,arrived;
  const gate=new Promise(r=>release=r),requested=new Promise(r=>arrived=r);
  await page.route('**/assets/pro/fotos.css?*',async r=>{arrived();await gate;await r.continue()});
  try{
    await page.goto('/pro.html#projeto-aprimore',{waitUntil:'domcontentloaded'});
    await requested;
    const button=page.locator('.aprimore .simulate');
    await button.scrollIntoViewIfNeeded();
    const box=await button.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();release();
    await page.waitForFunction(()=>[...document.styleSheets].some(s=>s.href?.includes('/assets/pro/fotos.css?')));
    await page.mouse.up();
    await expect(button).toHaveText('Reiniciar');
    await expect(page.locator('.capa')).toHaveCount(4);
    await expect(page.locator('html')).toHaveCSS('overflow-anchor','none');
    await page.mouse.move(20,300);
    await page.mouse.wheel(0,2500);
    await expect(page.locator('html')).not.toHaveCSS('overflow-anchor','none');
    await expect(button).not.toBeInViewport();
  }finally{release()}
});
