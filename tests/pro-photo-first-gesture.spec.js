const {test,expect}=require('@playwright/test');

for(const width of [320,390,768,1440])test('primeiro clique no contraste durante a montagem das fotos: '+width,async({page})=>{
  await page.setViewportSize({width,height:640});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  let release,arrived;
  const gate=new Promise(r=>release=r),requested=new Promise(r=>arrived=r);
  await page.route('**/assets/pro/fotos.css?*',async r=>{arrived();await gate;await r.continue()});
  try{
    await page.goto('/pro.html#projeto-aprimore',{waitUntil:'domcontentloaded'});
    await requested;
    // Isole a chegada da folha das fotos do ajuste inicial de fontes/âncora.
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const button=page.locator('.aprimore .simulate');
    await button.scrollIntoViewIfNeeded();
    await expect(button).toBeInViewport();
    const box=await button.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    expect(await page.evaluate(({x,y})=>Boolean(document.elementFromPoint(x,y)?.closest('.simulate')),{x,y})).toBe(true);
    await page.mouse.move(x,y);await page.mouse.down();
    release();
    await page.waitForFunction(()=>[...document.styleSheets].some(s=>s.href?.includes('/assets/pro/fotos.css?')));
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await page.mouse.up();
    await expect(button).toHaveText('Reiniciar',{timeout:2000});
    await expect(page.getByRole('switch',{name:'Alto contraste'})).toBeChecked();
    await expect(page.locator('.capa')).toHaveCount(4);
    await expect.poll(()=>page.locator('.capa').first().evaluate(e=>e.getBoundingClientRect().height)).toBeGreaterThan(300);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await expect(button).toBeInViewport();
  }finally{release()}
});
