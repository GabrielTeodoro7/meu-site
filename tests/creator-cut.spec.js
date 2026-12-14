const {test,expect}=require('@playwright/test');

for(const width of [390,1280]){
  test('Creator camera follows natural scroll and hands off to clips at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/');
    const root=page.locator('html'),stage=page.locator('#creator-stage');
    const transform=()=>stage.evaluate(e=>getComputedStyle(e,'::before').transform);
    await expect(page.locator('link[href*="creator-cut.css"]')).toHaveCount(0);
    await page.evaluate(()=>window.scrollTo({top:110,behavior:'instant'}));
    await expect(root).toHaveAttribute('data-creator-camera','');
    await expect.poll(transform).not.toBe('none');
    const first=await transform();
    await page.evaluate(()=>window.scrollTo({top:310,behavior:'instant'}));
    await expect.poll(transform).not.toBe(first);
    expect(await page.evaluate(()=>window.scrollY)).toBe(310);
    const clips=page.getByRole('link',{name:'Ver clipes e bastidores',exact:true});
    await clips.press('Enter');
    await expect(page).toHaveURL(/#conteudo$/);
    const heading=page.getByRole('heading',{name:'Melhores momentos.'});
    await expect(heading).toBeFocused();
    await expect(page.getByRole('button',{name:'Vídeos',exact:true})).toHaveAttribute('aria-pressed','true');
    await expect.poll(()=>heading.evaluate(el=>Number(el.closest('.section-head').style.getPropertyValue('--reveal')))).toBeGreaterThan(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(root).not.toHaveAttribute('data-creator-camera');
    await expect(page.locator('#conteudo')).toBeVisible();
    await expect(heading).toBeFocused();
  });
}

test('Creator motion preference keeps the scene still and clips reachable',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
  await page.goto('/');
  const root=page.locator('html'),stage=page.locator('#creator-stage');
  const transform=()=>stage.evaluate(e=>getComputedStyle(e,'::before').transform);
  await page.evaluate(()=>window.scrollTo({top:160,behavior:'instant'}));
  await expect.poll(transform).not.toBe('none');
  const fixed=await transform();
  await page.evaluate(()=>window.scrollTo({top:280,behavior:'instant'}));
  await expect.poll(transform).toBe(fixed);
  await expect(root).not.toHaveAttribute('data-creator-camera');
  await page.getByRole('link',{name:'Ver clipes e bastidores'}).press('Enter');
  await expect(page.getByRole('heading',{name:'Melhores momentos.'})).toBeFocused();
});

test('Creator clip link is still a native link without scripts',async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:640}});
  try{
    await page.goto('/');
    await page.getByRole('link',{name:'Ver clipes e bastidores'}).click();
    await expect(page).toHaveURL(/#conteudo$/);
    await expect(page.getByRole('heading',{name:'Melhores momentos.'})).toBeVisible();
  }finally{await page.close()}
});
