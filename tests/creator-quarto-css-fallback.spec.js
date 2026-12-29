const {test,expect}=require('@playwright/test');

for (const reducedMotion of ['reduce','no-preference']) {
  test('Creator is usable when the room stylesheet fails: '+reducedMotion,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion});
    await page.route('https://player.kick.com/**',route=>route.abort());
    await page.route('**/assets/serra/quarto.css?*',route=>route.abort('failed'));
    const stylesheet=page.waitForEvent('requestfailed',{predicate:r=>r.url().includes('/assets/serra/quarto.css?')});
    await page.goto('/');
    if(reducedMotion==='reduce')await page.locator('h1').press('Shift');
    await stylesheet;
    // Without its styling, the room must not replace the navigation or the activity grid.
    await expect(page.locator('.studio-view')).toHaveCount(0);
    await expect(page.locator('.quarto-tela,.fixa,.cena')).toHaveCount(0);
    await expect(page.locator('#lifestyle > .lifestyle-grid #muay-thai h3')).toHaveText(/Muay Thai/);
    await page.locator('.pontos a[href="#muay-thai"]').press('Enter');
    await expect(page).toHaveURL(/#muay-thai$/);
    await expect(page.locator('#muay-thai')).toBeInViewport();
  });
}

test('a transição não reserva duas telas vazias enquanto o quarto carrega sem WebGL',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      return /webgl/i.test(kind)?null:getContext.call(this,kind,...args);
    };
  });
  let arrived,release;
  const requested=new Promise(resolve=>{arrived=resolve});
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/assets/serra/quarto.css?*',async route=>{
    arrived();
    await gate;
    await route.continue();
  });
  try{
    await page.goto('/');
    await requested;
    await expect(page.locator('html')).toHaveAttribute('data-serra','');
    const passage=page.locator('.studio-view');
    await expect(passage).toBeHidden({timeout:1200});
    release();
    await expect(page.locator('html')).toHaveClass(/\bquarto\b/);
    await expect(passage).toBeHidden();
    await expect(page.locator('#aovivo h2')).toBeVisible();
  }finally{release();}
});

test('Creator preserva a navegação se a folha do quarto não chega',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.route('https://player.kick.com/**',route=>route.abort());
  let release,finished;
  const gate=new Promise(resolve=>{release=resolve});
  const done=new Promise(resolve=>{finished=resolve});
  await page.route('**/assets/serra/quarto.css?*',async route=>{
    try{await gate;await route.continue()}catch{}finally{finished()}
  });
  try{
    const requested=page.waitForRequest('**/assets/serra/quarto.css?*');
    await page.goto('/#aovivo',{waitUntil:'domcontentloaded'});
    await requested;
    await expect(page.locator('.studio-view')).toHaveCount(0,{timeout:12000});
    await page.locator('.pontos a[href="#muay-thai"]').press('Enter');
    await expect(page).toHaveURL(/#muay-thai$/);
    await expect(page.locator('#muay-thai')).toBeInViewport();
    release();
    await done;
    await expect(page.locator('.quarto-tela,.fixa,.cena')).toHaveCount(0);
    await expect(page.locator('#lifestyle > .lifestyle-grid')).toBeVisible();
  }finally{release();}
});
