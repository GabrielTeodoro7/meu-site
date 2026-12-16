const {test,expect}=require('@playwright/test');

for (const route of ['/', '/pro.html']) {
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

for(const width of [320,1280]){
  test('Creator opening cuts between reel frames without a wireframe canvas at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:640});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/');
    const trigger=page.locator('#gt-replay');
    const dialog=page.locator('#gt-intro');
    const strip=dialog.locator('.gt-reel-strip');
    await trigger.press('Enter');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('canvas')).toHaveCount(0);
    await expect(strip.locator('button')).toHaveCount(6);
    await expect(strip.locator('[data-current]')).toHaveCount(1);
    await expect(dialog.locator('.gt-reel-frame')).toHaveText('01');
    const title=await dialog.locator('.gt-intro-title').boundingBox();
    expect(title.x).toBeGreaterThanOrEqual(0);
    expect(title.x+title.width).toBeLessThanOrEqual(width);
    await expect(dialog.locator('.gt-reel-frame')).toHaveText('02');
    await expect(strip.locator('button').nth(1)).toHaveAttribute('data-current','');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}

for(const path of ['/', '/pro.html']){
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

for(const [width,height] of [[390,844],[844,390]]){
  test(`Creator opening separates the reel frame and captions at ${width}x${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/');
    await page.locator('#gt-replay').press('Enter');
    const dialog=page.locator('#gt-intro');
    await expect(dialog.locator('.gt-reel-frame')).toHaveText('02');
    const copy=await dialog.locator('.gt-intro-copy').boundingBox();
    const reel=await dialog.locator('.gt-reel-art').boundingBox();
    const footer=await dialog.locator('.gt-intro-bottom').boundingBox();
    expect(reel.height).toBeGreaterThan(72);
    expect(reel.y+reel.height).toBeLessThanOrEqual(copy.y);
    expect(copy.y+copy.height).toBeLessThanOrEqual(footer.y+1);
    await expect(dialog.getByRole('button',{name:/Pular abertura/})).toBeInViewport();
    await expect(dialog.locator('.gt-intro-bottom')).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(page.locator('#gt-replay')).toBeFocused();
  });
}

for(const [width,height] of [[568,320],[780,290]]){
  test(`The Creator frame number fits a short display at ${width}x${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/');
    await page.locator('#gt-replay').press('Enter');
    const dialog=page.locator('#gt-intro');
    const number=dialog.locator('.gt-reel-frame');
    await expect(number).toHaveText('02');
    const n=await number.boundingBox();
    const r=await dialog.locator('.gt-reel-art').boundingBox();
    expect(r.height).toBeGreaterThanOrEqual(75);
    expect(n.height).toBeGreaterThanOrEqual(16);
    expect(n.y+n.height).toBeLessThanOrEqual(r.y+r.height-3);
    await expect(dialog.locator('.gt-intro-bottom')).toBeInViewport();
  });
}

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

test('Creator keeps one continuous full-bleed shot behind six timed titles',async({page})=>{
  await page.setViewportSize({width:390,height:760});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  await page.goto('/');
  await page.clock.pauseAt(new Date(Date.now()+1000));
  const trigger=page.locator('#gt-replay');
  const dialogue=page.locator('#gt-intro');
  const frame=dialogue.locator('.gt-reel-frame');
  const art=dialogue.locator('video');
  const active=dialogue.locator('[data-frame-art][data-active]');
  await trigger.press('Enter');
  await expect(dialogue).toBeVisible();
  await page.clock.runFor(100);
  await expect(art).toHaveAttribute('aria-hidden','true');
  await expect(dialogue.locator('[data-frame-art]')).toHaveCount(6);
  await expect(dialogue.locator('svg,canvas')).toHaveCount(0);
  await expect(art).toHaveCSS('object-fit','cover');
  const screen=await art.boundingBox();
  expect(screen).toEqual({x:0,y:0,width:390,height:760});
  const titles=new Set();
  const shapes=['origem','jogos','fe','disciplina','resenha','identidade'];
  for(const [i,shape] of shapes.entries()){
    await expect(frame).toHaveText(String(i+1).padStart(2,'0'));
    await expect(active).toHaveCount(1);
    await expect(active).toHaveAttribute('data-frame-art',shape);
    await expect(active).toHaveAttribute('aria-current','step');
    titles.add(await dialogue.locator('.gt-intro-title').textContent());
    if(i<shapes.length-1)await page.clock.runFor(1750);
  }
  expect(titles.size).toBe(6);
  await page.keyboard.press('Escape');
  await expect(dialogue).toBeHidden();
  await expect(trigger).toBeFocused();
});

for(const [width,height] of [[320,640],[780,290]]){
  test(`Creator can pause a reel frame and resume without skipping it at ${width}×${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.clock.install();
    await page.goto('/');
    await page.clock.pauseAt(await page.evaluate(()=>Date.now()+60000));
    const play=page.locator('#gt-replay'), dialog=page.locator('#gt-intro');
    const frame=dialog.locator('.gt-reel-frame'), progress=dialog.locator('.gt-intro-progress span');
    await play.press('Enter');
    await expect(dialog).toBeVisible();
    await page.clock.runFor(120);
    await expect(frame).toHaveText('01');
    const pause=dialog.getByRole('button',{name:'Pausar',exact:true});
    const skip=dialog.getByRole('button',{name:/Pular abertura/});
    await expect(pause).toBeInViewport();
    await expect(skip).toBeInViewport();
    await pause.press('Enter');
    const resume=dialog.getByRole('button',{name:'Continuar',exact:true});
    await expect(resume).toBeFocused();
    const stopped=await progress.evaluate(el=>el.style.transform);
    await page.clock.fastForward(12000);
    await expect(dialog).toBeVisible();
    await expect(frame).toHaveText('01');
    expect(await progress.evaluate(el=>el.style.transform)).toBe(stopped);
    await resume.press('Enter');
    await expect(pause).toBeFocused();
    await expect(frame).toHaveText('01');
    await page.clock.fastForward(2100);
    await expect(frame).toHaveText('02');
    await pause.press('Enter');
    await skip.click();
    await expect(dialog).toBeHidden();
    await expect(play).toBeFocused();
    await play.press('Enter');
    await expect(pause).toBeVisible();
    await page.clock.runFor(120);
    await expect(frame).toHaveText('01');
  });
}

test('Creator keeps the current frame while the page is hidden and waits for Continuar',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  await page.goto('/');
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+60000));
  const play=page.locator('#gt-replay'),dialog=page.locator('#gt-intro'),frame=dialog.locator('.gt-reel-frame');
  const progress=dialog.locator('.gt-intro-progress span');
  const setHidden=async hidden=>page.evaluate(value=>{
    Object.defineProperty(document,'hidden',{value,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
  },hidden);
  await play.press('Enter');
  await expect(dialog).toBeVisible();
  await page.clock.runFor(1950);
  await expect(frame).toHaveText('02');
  const stopped=await progress.evaluate(el=>el.style.transform);
  await setHidden(true);
  await page.clock.fastForward(15000);
  await setHidden(false);
  const resume=dialog.getByRole('button',{name:'Continuar',exact:true});
  await expect(dialog).toBeVisible({timeout:2000});
  await expect(resume).toBeVisible();
  await page.clock.fastForward(2500);
  await expect(frame).toHaveText('02');
  expect(await progress.evaluate(el=>el.style.transform)).toBe(stopped);
  await resume.press('Enter');
  await page.clock.fastForward(1700);
  await expect(frame).toHaveText('03');
  await page.keyboard.press('Escape');
  await expect(play).toBeFocused();
});

test('Creator shows frame one before animation callbacks, including on replay',async({page})=>{
  await page.setViewportSize({width:390,height:640});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  await page.goto('/');
  const dialog=page.locator('#gt-intro');
  const snapshot=()=>dialog.evaluate(el=>({
    frame:el.querySelector('.gt-reel-frame').textContent,
    art:el.querySelector('[data-frame-art][data-active]')?.dataset.frameArt,
    title:el.querySelector('.gt-intro-title').textContent,
    progress:el.querySelector('.gt-intro-progress span').style.transform,
  }));
  const expectFirst=()=>expect(snapshot()).resolves.toEqual({
    frame:'01',art:'origem',title:'Bem-vindo ao Universo GT.',progress:'scaleX(0)',
  });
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
  await page.locator('#gt-replay').press('Enter');
  await expect(dialog).toBeVisible();
  await page.clock.fastForward(2050);
  await expect(dialog.locator('.gt-reel-frame')).toHaveText('02');
  await page.keyboard.press('Escape');
  await playBeforeNextFrame();
  await expectFirst();
});


for(const [width,height] of [[320,640],[780,290]]){
  test(`Creator can choose and hold any opening frame at ${width}×${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.clock.install();
    await page.goto('/');
    await page.clock.pauseAt(await page.evaluate(()=>Date.now()+60000));
    const play=page.locator('#gt-replay'),dialog=page.locator('#gt-intro');
    const chooser=dialog.getByRole('group',{name:'Cenas da abertura'});
    await play.press('Enter');
    const fourth=chooser.getByRole('button',{name:'Cena 4: Disciplina'});
    await expect(fourth).toBeInViewport();
    const last=chooser.getByRole('button',{name:'Cena 6: Identidade'});
    await expect(last).toBeInViewport();
    expect((await last.boundingBox()).width).toBeGreaterThanOrEqual(28);
    expect((await last.boundingBox()).height).toBeGreaterThanOrEqual(28);
    await fourth.press('Enter');
    await expect(fourth).toBeFocused();
    await expect(fourth).toHaveAttribute('aria-current','step');
    await expect(dialog.locator('.gt-reel-frame')).toHaveText('04');
    await expect(dialog.locator('[data-frame-art][data-active]')).toHaveAttribute('data-frame-art','disciplina');
    await page.clock.fastForward(12000);
    await expect(dialog.locator('.gt-reel-frame')).toHaveText('04');
    await last.click();
    await expect(dialog.locator('.gt-reel-frame')).toHaveText('06');
    await expect(last).toHaveAttribute('aria-current','step');
    await expect(fourth).not.toHaveAttribute('aria-current');
    await fourth.press('Space');
    await dialog.getByRole('button',{name:'Continuar',exact:true}).press('Enter');
    await page.clock.fastForward(1840);
    await expect(dialog.locator('.gt-reel-frame')).toHaveText('05');
    await page.keyboard.press('Escape');
    await expect(play).toBeFocused();
  });
}
