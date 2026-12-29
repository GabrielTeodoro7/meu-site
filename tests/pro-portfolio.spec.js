const {test,expect}=require('@playwright/test');

test('Curriculum and professional contact work from the first screen', async ({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto('/pro.html');
  const cv=page.locator('.hero .cv-link');
  await expect(cv).toBeInViewport({ratio:1});
  const [download]=await Promise.all([page.waitForEvent('download'), cv.click()]);
  expect(download.suggestedFilename()).toBe('Gabriel-Teodoro.pdf');
  const file = require('node:fs').readFileSync(await download.path());
  expect(file.subarray(0,5).toString()).toBe('%PDF-');
  await page.locator('#menu-toggle').press('Enter');
  await page.getByRole('link',{name:'Contato',exact:true}).press('Enter');
  await expect(page.locator('#contato')).toBeInViewport();
  await expect(page.getByRole('link',{name:'Falar no Instagram'})).toHaveAttribute('href','https://www.instagram.com/ugabrielteodoro');
  await expect(page.locator('#menu-toggle')).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#contato')).toBeFocused();
});

test('The full GitHub list stays searchable and reachable by keyboard', async ({page})=>{
  await page.route('https://api.github.com/**',route=>route.fulfill({
    json:new URL(route.request().url()).pathname.endsWith('/repos')
      ? Array.from({length:8},(_,i)=>({name:'Exemplo-'+i,description:'Especialidade '+i})) : {}
  }));
  await page.goto('/pro.html#projetos');
  const rows=page.locator('#repos article:visible');
  const more=page.locator('#repos-more');
  await expect(rows).toHaveCount(3);
  await more.press('Enter');
  await expect(rows).toHaveCount(8);
  await expect(rows.nth(3).locator('a')).toBeFocused();
  await more.press('Enter');
  await expect(rows).toHaveCount(3);
  await page.locator('#repo-search').fill('Especialidade 7');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Exemplo-7');
  await expect(more).toBeHidden();
  await page.locator('#repo-search').clear();
  await expect(rows).toHaveCount(3);
});

for(const [width,height] of [[320,640],[375,812],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]]){
  test('Pro camera splits the name, crosses the chapters and comes back at '+width,async({page})=>{
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.setViewportSize({width,height});
    await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
    await page.goto('/pro.html');
    await page.evaluate(()=>document.fonts.ready);
    const advance=async(selector,frac)=>page.locator(selector).evaluate(async(el,f)=>{
      const box=el.getBoundingClientRect();
      scrollBy({top:box.top+box.height*.5-innerHeight*f,behavior:'instant'});
      for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
    },frac);
    const portrait=()=>page.locator('.pro-signature').evaluate(el=>getComputedStyle(el).transform);
    const initial=await portrait();
    await advance('.ascent',.46);
    await expect.poll(portrait).not.toBe(initial);
    for(const link of await page.locator('.hero-caption :is(button,a):visible').all()){
      const box=await link.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x+box.width).toBeLessThanOrEqual(width+1);
    }
    await page.evaluate(()=>scrollTo(0,0));
    await expect.poll(portrait).toBe(initial);
    const names=()=>page.locator('h1 b').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().x+el.getBoundingClientRect().width/2));
    const [left,right]=await names();
    await advance('.ascent',.3);
    await expect.poll(async()=>(await names())[0]).toBeLessThan(left);
    expect((await names())[1]).toBeGreaterThan(right);
    // Keep the downloaded scene pending until the first visit on desktop.
    // Its unloaded transform must not become the baseline for the return trip.
    let releaseHeist;
    if(width===1440){
      const pending=new Promise(resolve=>{releaseHeist=resolve});
      await page.route('**/assets/filme/bicho.js?*',async route=>{
        await pending;
        await route.continue();
      });
    }
    const go=(chapter,at)=>page.locator(chapter).evaluate(async(el,f)=>{
      const box=el.getBoundingClientRect();
      scrollBy({top:box.top+f*(box.height-innerHeight),behavior:'instant'});
      for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
    },at);
    for(const [scene,moving,at] of [['.pede','.ticket',.4],['.aprimore','.agenda',.4],['.launch','.bolts',.5],['.heist','.vermelho',.6]]){
      const read=()=>page.locator(moving).evaluate(el=>getComputedStyle(el).transform);
      await go(scene,at);
      await expect(page.locator(moving)).toBeInViewport();
      if(scene==='.heist'){
        releaseHeist?.();
        await expect.poll(read).not.toBe('none');
      }
      const before=await read();
      await go(scene,at+.12);
      await expect.poll(read).not.toBe(before);
      await go(scene,at);
      await expect.poll(read).toBe(before);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(page.locator('body')).not.toHaveClass(/tracking/);
    expect(await page.locator('[data-scene]').evaluateAll(nodes=>nodes.every(el=>
      !el.style.getPropertyValue('--depth')&&!el.style.getPropertyValue('--turn')))).toBe(true);
  });
}

test('The GitHub list behind the fixed bar does not move a direct journal visit',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const calls=[];
  await page.route('https://api.github.com/**',route=>{
    calls.push(route.request().url());
    return route.fulfill({json:[]});
  });
  await page.goto('/pro.html#resenha',{waitUntil:'networkidle'});
  expect(calls).toEqual([]);
  await expect(page.locator('#panel-resenha h2')).toBeInViewport({ratio:1});
  await page.locator('.github').evaluate(section=>section.scrollIntoView({block:'center'}));
  await expect.poll(()=>calls.length).toBe(2);
});

test('Opting out of motion keeps every case accessible offline from external services',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://**',r=>r.abort());
  await page.goto('/pro.html#projetos');
  await expect(page.locator('.study .simulate')).toHaveCount(3);
  await expect(page.locator('body')).not.toHaveClass(/tracking/);
  for(const sel of ['.pede','.aprimore','.launch']){
    const item=page.locator(sel);
    await item.scrollIntoViewIfNeeded();
    await item.locator('.simulate').click();
    await expect(item.locator('.study')).toHaveClass(/preview/);
    await expect(item.locator('.case-copy h3')).toBeVisible();
    await expect(item.locator('.illustration')).toHaveCSS('transition-duration','0s');
  }
});

test('Only the official Aprimore appears even when GitHub also returns the other edition', async ({page})=>{
  await page.route('https://api.github.com/**',route=>route.fulfill({
    json:new URL(route.request().url()).pathname.endsWith('/repos')
      ? [{name:'aprimore7.0'},{name:'aprimore6.0'}] : {public_repos:2}
  }));
  await page.goto('/pro.html#projetos');
  const list=page.locator('#repos article');
  await expect(list).toHaveCount(1);
  await expect(list.locator('a')).toHaveAttribute('href','https://github.com/GabrielTeodoro7/aprimore6.0');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content',/Aprimore 6\.0/);
  const sample=page.locator('.aprimore .study');
  const task=sample.locator('.task').first();
  const normal=await task.evaluate(node=>getComputedStyle(node).backgroundColor);
  await sample.getByRole('button',{name:'Ativar alto contraste'}).click();
  await expect(task).toHaveCSS('background-color','rgb(255, 223, 98)');
  await expect(sample.locator('.agenda')).toHaveCSS('background-color','rgb(8, 21, 37)');
  await sample.getByRole('button',{name:'Reiniciar'}).click();
  await expect(task).toHaveCSS('background-color',normal);
});
