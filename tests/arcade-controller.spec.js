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

for(const {game,anchor,button,notice,focus} of [
  {game:'reflex',anchor:'gt-arcade',button:'#arcade-start',notice:'#arcade-status',focus:'#arcade-target'},
  {game:'memory',anchor:'gt-memory',button:'#memory-start',notice:'#memory-status',focus:'.memory-card'}
]){
  test(`Arcade: ${game} permite nova tentativa após o módulo demorar`,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.addInitScript(()=>{delete window.IntersectionObserver;});
    await page.clock.install();
    let attempts=0,release;
    const slow=new Promise(resolve=>release=resolve);
    await page.route(`**/arcade-${game}.js?*`,async route=>{
      if(++attempts===1)await slow;
      return route.continue();
    });
    try{
      await page.goto('/#'+anchor);
      const control=page.locator(button);
      await control.press('Enter');
      await expect.poll(()=>attempts).toBe(1);
      await page.clock.fastForward(8100);
      await expect(page.locator(notice)).toContainText(/tentar de novo|tentar novamente/,{timeout:1500});
      await expect(control).not.toHaveAttribute('aria-busy','true');
      await expect(control).toBeFocused();
      await control.press('Enter');
      const target=page.locator(focus).first();
      await expect(target).toBeFocused();
      const status=await page.locator(notice).textContent();
      const late=page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/arcade-'+game+'.js'));
      release();
      await late;
      await page.clock.runFor(50);
      await expect(target).toBeFocused();
      await expect(page.locator(notice)).toHaveText(status);
      expect(attempts).toBe(2);
    }finally{release()}
  });
}

for (const first of ['arcade-start','memory-start']) {
  test('Arcade respeita a última escolha durante a carga inicial, após '+first,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.addInitScript(()=>{delete window.IntersectionObserver;});
    let attempts=0,reflex=0,release;
    const gate=new Promise(resolve=>release=resolve);
    await page.route('**/arcade.js?*',async route=>{attempts++;await gate;return route.continue()});
    await page.route('**/arcade-reflex.js?*',route=>{reflex++;return route.continue()});
    try{
      await page.goto('/#gt-arcade');
      const original=page.locator('#'+first),quick=page.locator('#memory-quick');
      const originalNotice=page.locator(first==='arcade-start'?'#arcade-status':'#memory-status');
      const initial=await originalNotice.textContent();
      await original.press('Enter');
      await expect.poll(()=>attempts).toBe(1);
      await expect(original).toHaveAttribute('aria-busy','true');
      await quick.press('Enter');
      await expect(quick).toHaveAttribute('aria-busy','true',{timeout:1500});
      await expect(original).not.toHaveAttribute('aria-busy','true');
      if(first==='arcade-start')await expect(originalNotice).toHaveText(initial);
      release();
      await expect(page.locator('.memory-card')).toHaveCount(8);
      await expect(page.locator('.memory-card').first()).toBeFocused();
      await expect(quick).not.toHaveAttribute('aria-busy','true');
      expect(attempts).toBe(1);
      expect(reflex).toBe(0);
    }finally{release()}
  });
}
