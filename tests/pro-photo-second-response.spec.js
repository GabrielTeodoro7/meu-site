const {test,expect}=require('@playwright/test');

test('Modo Pro aplica a folha baixada uma vez sem depender de outra resposta',async({page})=>{
  await page.setViewportSize({width:390,height:640});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  let calls=0,release,arrived;
  const gate=new Promise(r=>release=r),requested=new Promise(r=>arrived=r);
  await page.route('**/assets/pro/fotos.css?*',async r=>{
    if(++calls===1){arrived();await gate;return r.continue()}
    return r.abort('failed');
  });
  try{
    await page.goto('/pro.html#projeto-aprimore',{waitUntil:'domcontentloaded'});
    await requested;
    // Isole a chegada da folha das fotos do ajuste inicial de fontes/âncora.
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const button=page.locator('.aprimore .simulate');
    await button.scrollIntoViewIfNeeded();
    const box=await button.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();release();
    await page.waitForFunction(()=>[...document.styleSheets].some(s=>s.href?.includes('/assets/pro/fotos.css?')));
    await page.mouse.up();
    await expect(button).toHaveText('Reiniciar');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.capa')).toHaveCount(4);
    await expect(page.locator('.capa').first()).toHaveCSS('position','relative');
    await expect.poll(()=>page.locator('.capa').first().evaluate(e=>e.getBoundingClientRect().height)).toBeGreaterThan(300);
    expect(calls).toBe(1);
    await expect(button).toBeInViewport();
  }finally{release()}
});

test('alternar animação e fotos reutiliza a folha sem baixar de novo',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  let requests=0;
  await page.route('**/assets/pro/fotos.css?*',r=>++requests===1?r.continue():r.abort('failed'));
  await page.goto('/pro.html');
  const root=page.locator('html'),photo=page.locator('.capa').first();
  await expect(root).toHaveAttribute('data-pro-fotos','');
  await expect(photo).toHaveCSS('position','relative');
  for(let i=0;i<2;i++){
    await page.getByRole('button',{name:'Ligar animação'}).click();
    await expect(root).not.toHaveAttribute('data-pro-fotos');
    await expect(photo).toBeHidden();
    await page.getByRole('button',{name:'Parar animação'}).click();
    await expect(root).toHaveAttribute('data-pro-fotos','');
    await expect(photo).toHaveCSS('position','relative');
  }
  expect(requests).toBe(1);
});
