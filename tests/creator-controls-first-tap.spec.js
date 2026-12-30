const {test,expect}=require('@playwright/test');

for(const width of [320,390])test('o primeiro clique em Personalizar funciona se o quarto carrega durante o gesto: '+width,async({page})=>{
  await page.setViewportSize({width,height:640});
  await page.emulateMedia({reducedMotion:'no-preference'});
  let release,arrived;
  const gate=new Promise(r=>release=r),requested=new Promise(r=>arrived=r);
  await page.route('**/assets/serra/quarto.css?*',async route=>{arrived();await gate;await route.continue()});
  await page.route('https://**/*',route=>route.abort());
  try {
    await page.goto('/');
    await requested;
    const button=page.locator('#gt-customize');
    await button.scrollIntoViewIfNeeded();
    await expect(button).toBeInViewport();
    const box=await button.boundingBox(),x=box.x+3,y=box.y+box.height/2;
    expect(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id,{x,y})).toBe('gt-customize');
    await page.mouse.move(x,y);
    await page.mouse.down();
    release();
    // O CSS chega entre pointerdown e pointerup.
    await page.waitForFunction(()=>[...document.styleSheets].some(s=>s.href?.includes('/assets/serra/quarto.css?')));
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await page.mouse.up();
    await expect(page.getByRole('dialog',{name:'Personalizar experiência'})).toBeVisible({timeout:2400});
    await expect(page.locator('html')).toHaveClass(/\bquarto\b/);
    await expect(page.getByRole('checkbox',{name:'Ativar animações'})).toBeChecked();
  }finally{release()}
});
