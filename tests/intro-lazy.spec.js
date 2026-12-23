const {test,expect}=require('@playwright/test');

for (const route of ['/']) {
  test('3D intro is fetched only when requested and skips cleanly on '+route,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion:'no-preference'});
    const paths=[];
    page.on('request',r=>paths.push(new URL(r.url()).pathname));
    await page.goto(route,{waitUntil:'networkidle'});
    const intro=page.locator('#gt-intro'), replay=page.locator('#gt-replay');
    await expect(intro).not.toBeVisible();
    expect(paths.some(x=>/\/cinematic-intro\.(js|css)$/.test(x))).toBe(false);
    await replay.click();
    await expect(intro).toBeVisible();
    await expect(intro).toHaveCSS('position','fixed');
    expect(paths.filter(x=>/\/cinematic-intro\.(js|css)$/.test(x))).toHaveLength(2);
    await page.keyboard.press('Escape');
    await expect(intro).not.toBeVisible();
    await expect(replay).toBeFocused();
  });
}

test('reduced motion never loads the renderer, even after clicking Replay',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const paths=[];
  page.on('request',r=>paths.push(new URL(r.url()).pathname));
  await page.goto('/',{waitUntil:'networkidle'});
  await page.locator('#gt-replay').click();
  await expect(page.locator('#gt-intro-status')).toContainText('desativada');
  expect(paths.some(x=>/\/cinematic-intro\.(js|css)$/.test(x))).toBe(false);
  await expect(page.locator('#gt-intro')).not.toBeVisible();
});

test('opted-in intro does not interrupt arrival at a section',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>localStorage.setItem('gt-auto-intro','on'));
  const paths=[];
  page.on('request',r=>paths.push(new URL(r.url()).pathname));
  await page.goto('/#parcerias',{waitUntil:'networkidle'});
  expect(paths.some(x=>/\/cinematic-intro\.(js|css)$/.test(x))).toBe(false);
  await expect(page.locator('#gt-intro')).not.toBeVisible();
  await expect(page.getByRole('heading',{name:'Parcerias e collabs.'})).toBeVisible();
});

test('opening styles recover if the first download fails', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  let count=0;
  await page.route('**/cinematic-intro.css?*',route=>++count===1
    ? route.fulfill({status:503,body:''}) : route.continue());
  await page.goto('/');
  const replay=page.locator('#gt-replay');
  await replay.click();
  await expect(page.locator('#gt-intro-status')).toContainText('Tente de novo');
  await expect(page.locator('#gt-intro')).not.toBeVisible();
  await replay.click();
  await expect(page.locator('#gt-intro')).toBeVisible();
  await expect(page.locator('#gt-intro')).toHaveCSS('position','fixed');
  expect(count).toBe(2);
});

for(const [width,height] of [[320,640],[390,844],[1280,640],[844,390],[568,320],[780,290]]){
  test(`Creator opening parts two GT doors over the real page at ${width}x${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.clock.install();
    await page.goto('/');
    await page.clock.pauseAt(await page.evaluate(()=>Date.now()+60000));
    const trigger=page.locator('#gt-replay'),dialog=page.locator('#gt-intro');
    const doors=()=>dialog.locator('.gt-intro-doors i').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().x));
    await trigger.press('Enter');
    await expect(dialog).toBeVisible();
    await page.clock.runFor(200);
    await expect(dialog).toHaveAttribute('data-act','corredor');
    await expect(dialog.getByRole('button',{name:/Pular abertura/})).toBeInViewport({ratio:1});
    await expect(dialog.getByRole('button',{name:'Pausar',exact:true})).toBeInViewport({ratio:1});
    const title=await dialog.locator('.gt-intro-title').boundingBox();
    expect(title.x).toBeGreaterThanOrEqual(0);
    expect(title.x+title.width).toBeLessThanOrEqual(width);
    const [g,t]=await doors();
    await page.clock.runFor(3700);
    await expect(dialog).toHaveAttribute('data-act','portas');
    const [g2,t2]=await doors();
    expect(g2).toBeLessThan(g);
    expect(t2).toBeGreaterThan(t);
    // O que aparece entre as portas é a capa, sem imagem de cobertura.
    await expect(dialog).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    await expect(page.locator('.creator-hero')).toBeInViewport();
    await page.clock.runFor(2000);
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(()=>scrollY)).toBe(0);
  });
}

test('skipping the opening returns the visitor to the same place',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const trigger=page.locator('#gt-replay');
  await trigger.scrollIntoViewIfNeeded();
  await expect(page.locator('html')).toHaveClass(/quarto/);
  await trigger.scrollIntoViewIfNeeded();
  const place=await page.evaluate(()=>scrollY);
  expect(place).toBeGreaterThan(0);
  await trigger.press('Enter');
  await expect(page.locator('#gt-intro')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#gt-intro')).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(Math.abs(await page.evaluate(()=>scrollY)-place)).toBeLessThanOrEqual(2);
});

for(const path of ['/']){
  test('a delayed opening does not interrupt a visitor who moved on: '+path,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion:'no-preference'});
    let release,requested;
    const unblock=new Promise(resolve=>release=resolve);
    const started=new Promise(resolve=>requested=resolve);
    await page.route('**/cinematic-intro.css?*',async route=>{
      requested();
      await unblock;
      await route.continue();
    });
    await page.goto(path);
    const replay=page.locator('#gt-replay');
    const dialog=page.locator('#gt-intro');
    await replay.press('Enter');
    await started;
    const theme=page.locator('#theme-toggle');
    await theme.focus();
    release();
    await page.evaluate(async()=>{
      const path=performance.getEntriesByType('resource').find(entry=>new URL(entry.name).pathname.endsWith('/cinematic-intro.js')).name;
      const {prepareIntro}=await import(path);
      await prepareIntro();
    });
    await expect(theme).toBeFocused();
    await expect(dialog).toBeHidden();
    await replay.press('Enter');
    await expect(dialog).toBeVisible();
  });
}

test('Creator gives feedback during a slow opening and clears it after retry',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'no-preference'});
  let release,requested,requests=0;
  const unblock=new Promise(resolve=>release=resolve);
  const started=new Promise(resolve=>requested=resolve);
  await page.route('**/cinematic-intro.css?*',async route=>{
    if(++requests!==1)return route.continue();
    requested();
    await unblock;
    await route.fulfill({status:503,body:''});
  });
  await page.goto('/');
  const replay=page.locator('#gt-replay');
  const status=page.locator('#gt-intro-status'),dialog=page.locator('#gt-intro');
  await replay.press('Enter');
  await started;
  await expect(status).toHaveText('Carregando abertura…',{timeout:1200});
  await expect(replay).toBeFocused();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  release();
  await expect(status).toContainText('Tente de novo');
  await replay.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(status).toBeEmpty();
  await page.keyboard.press('Escape');
  await expect(replay).toBeFocused();
});

test('a stalled opening stylesheet times out and can be retried',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  let release,requested,count=0;
  const unblock=new Promise(resolve=>release=resolve);
  const started=new Promise(resolve=>requested=resolve);
  await page.route('**/cinematic-intro.css?*',async route=>{
    if(++count!==1)return route.continue();
    requested();
    await unblock;
    await route.abort().catch(()=>{});
  });
  try{
    await page.goto('/');
    const replay=page.locator('#gt-replay'),status=page.locator('#gt-intro-status');
    await replay.press('Enter');
    await started;
    await expect(status).toHaveText('Carregando abertura…');
    await page.clock.fastForward(9000);
    await expect(status).toContainText('Tente de novo',{timeout:1500});
    await expect(replay).toBeFocused();
    await replay.press('Enter');
    await expect(page.locator('#gt-intro')).toBeVisible();
    expect(count).toBe(2);
    await expect(page.locator('link[href*="cinematic-intro.css"]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(replay).toBeFocused();
  }finally{release()}
});

test('an unresponsive intro script can be retried without a late duplicate opening',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  let release,requested,firstURL,requests=0;
  const unblock=new Promise(resolve=>release=resolve);
  const started=new Promise(resolve=>requested=resolve);
  await page.route('**/cinematic-intro.js?*',async route=>{
    if(++requests!==1)return route.continue();
    firstURL=route.request().url();
    requested();
    await unblock;
    await route.continue();
  });
  try{
    await page.goto('/');
    const replay=page.locator('#gt-replay'),status=page.locator('#gt-intro-status'),dialog=page.locator('#gt-intro');
    await replay.press('Enter');
    await started;
    await expect(status).toHaveText('Carregando abertura…');
    await page.clock.fastForward(9000);
    await expect(status).toContainText('Tente de novo',{timeout:1500});
    await replay.press('Enter');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    release();
    await page.evaluate(url=>import(url).then(()=>{}),firstURL);
    await expect(dialog).toBeHidden();
    await expect(replay).toBeFocused();
    await expect(page.locator('link[href*="cinematic-intro.css"]')).toHaveCount(1);
  }finally{release()}
});

for(const [width,height] of [[320,640],[780,290]]){
  test(`Creator can pause the opening and resume without losing the place at ${width}×${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.clock.install();
    await page.goto('/');
    await page.clock.pauseAt(await page.evaluate(()=>Date.now()+60000));
    const play=page.locator('#gt-replay'),dialog=page.locator('#gt-intro'),progress=dialog.locator('.gt-intro-progress span');
    const at=()=>progress.evaluate(el=>parseFloat(el.style.transform.slice(7)));
    await play.press('Enter');
    await expect(dialog).toBeVisible();
    await page.clock.runFor(1000);
    const pause=dialog.getByRole('button',{name:'Pausar',exact:true});
    const skip=dialog.getByRole('button',{name:/Pular abertura/});
    await pause.press('Enter');
    const resume=dialog.getByRole('button',{name:'Continuar',exact:true});
    await expect(resume).toBeFocused();
    const stopped=await at();
    expect(stopped).toBeGreaterThan(.1);
    expect(stopped).toBeLessThan(.3);
    await page.clock.fastForward(12000);
    await expect(dialog).toBeVisible();
    expect(await at()).toBe(stopped);
    await resume.press('Enter');
    await expect(pause).toBeFocused();
    await page.clock.runFor(500);
    expect(await at()).toBeGreaterThan(stopped);
    expect(await at()).toBeLessThan(.5);
    await skip.click();
    await expect(dialog).toBeHidden();
    await expect(play).toBeFocused();
    await play.press('Enter');
    await expect(pause).toBeVisible();
    await page.clock.runFor(100);
    expect(await at()).toBeLessThan(.1);
  });
}

test('Creator holds the opening while the page is hidden and waits for Continuar',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  await page.goto('/');
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+60000));
  const play=page.locator('#gt-replay'),dialog=page.locator('#gt-intro');
  const progress=dialog.locator('.gt-intro-progress span');
  const setHidden=async hidden=>page.evaluate(value=>{
    Object.defineProperty(document,'hidden',{value,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
  },hidden);
  await play.press('Enter');
  await expect(dialog).toBeVisible();
  await page.clock.runFor(1500);
  const stopped=await progress.evaluate(el=>el.style.transform);
  await setHidden(true);
  await page.clock.fastForward(15000);
  await setHidden(false);
  const resume=dialog.getByRole('button',{name:'Continuar',exact:true});
  await expect(resume).toBeVisible();
  await page.clock.fastForward(2500);
  expect(await progress.evaluate(el=>el.style.transform)).toBe(stopped);
  await resume.press('Enter');
  await page.clock.runFor(1700);
  await expect(dialog).toHaveAttribute('data-act','portas');
  await page.keyboard.press('Escape');
  await expect(play).toBeFocused();
});

test('Creator paints the closed doors before animation callbacks, including on replay',async({page})=>{
  await page.setViewportSize({width:390,height:640});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  await page.goto('/');
  const dialog=page.locator('#gt-intro');
  const expectFirst=()=>expect(dialog.evaluate(el=>({
    act:el.dataset.act,progress:el.querySelector('.gt-intro-progress span').style.transform,
    doors:[...el.querySelectorAll('.gt-intro-doors i')].map(door=>door.getBoundingClientRect().x),
  }))).resolves.toEqual({act:'corredor',progress:'scaleX(0)',doors:[0,195]});
  const playBeforeNextFrame=async()=>{
    await page.evaluate(async()=>{
      const raf=window.requestAnimationFrame;
      window.requestAnimationFrame=()=>0;
      document.getElementById('gt-replay').click();
      const dlg=document.getElementById('gt-intro');
      if(!dlg.open)await new Promise(resolve=>{
        const observer=new MutationObserver(()=>{
          if(dlg.open){observer.disconnect();resolve();}
        });
        observer.observe(dlg,{attributes:true,attributeFilter:['open']});
      });
      window.requestAnimationFrame=raf;
    });
    await expect(dialog).toBeVisible();
  };
  await playBeforeNextFrame();
  await expectFirst();
  await page.keyboard.press('Escape');
  await playBeforeNextFrame();
  await expectFirst();
});
