const {test,expect}=require('@playwright/test');

// Eventos de toque reais do Chromium via CDP, sem aparelho físico.
for(const recurso of ['palco.js','quarto.css'])for(const canceled of [false,true]){
  test('montagem tardia de '+recurso+' durante '+(canceled?'toque cancelado':'toque em Personalizar'),async({browser})=>{
    const context=await browser.newContext({isMobile:true,hasTouch:true,reducedMotion:'no-preference',viewport:{width:390,height:640}});
    const page=await context.newPage(),cdp=await context.newCDPSession(page);
    let release,arrived;
    const gate=new Promise(r=>release=r),requested=new Promise(r=>arrived=r);
    await page.route('**/assets/serra/'+recurso+'?*',async route=>{arrived();await gate;await route.continue()});
    await page.route('https://**/*',route=>route.abort());
    try{
      await page.goto('/');
      await requested;
      const button=page.locator('#gt-customize');
      await button.scrollIntoViewIfNeeded();
      const box=await button.boundingBox(),x=Math.round(box.x+3),y=Math.round(box.y+box.height/2);
      expect(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id,{x,y})).toBe('gt-customize');
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      release();
      await page.waitForFunction(()=>[...document.styleSheets].some(s=>s.href?.includes('/assets/serra/quarto.css?')));
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await cdp.send('Input.dispatchTouchEvent',{type:canceled?'touchCancel':'touchEnd',touchPoints:[]});
      const dialog=page.getByRole('dialog',{name:'Personalizar experiência'});
      if(canceled)await expect(dialog).not.toBeVisible();
      else await expect(dialog).toBeVisible({timeout:2400});
      await expect(page.locator('html')).toHaveClass(/\bquarto\b/);
      if(canceled){
        await expect(dialog).not.toBeVisible();
        await button.tap();
        await expect(dialog).toBeVisible();
      }
    }finally{release();await context.close()}
  });
}
