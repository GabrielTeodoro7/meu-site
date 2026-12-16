const {test,expect}=require('@playwright/test');

for (const [pagePath,shot] of [['/','vale'],['/pro.html','cume']]){
  test('Câmera, salto e volta ao atalho do '+shot,async({page})=>{
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.setViewportSize({width:390,height:844});
    const requests=[];
    page.on('request',req=>{
      const path=new URL(req.url()).pathname;
      if(/\/media\/.*\.(webm|mp4)$/.test(path))requests.push(path);
    });
    await page.goto(pagePath,{waitUntil:'networkidle'});
    expect(requests).toEqual([]);
    const launch=page.locator('#gt-watch');
    await expect(launch).toBeInViewport();
    await launch.click();
    const dialog=page.locator('#gt-intro'),film=dialog.locator('video');
    await expect(dialog.locator('canvas,svg')).toHaveCount(0);
    await expect(film).toHaveJSProperty('muted',true);
    await expect.poll(()=>film.evaluate(v=>v.videoWidth)).toBe(1260);
    await expect.poll(()=>film.evaluate(v=>v.currentTime)).toBeGreaterThan(.08);
    expect(await film.evaluate(v=>v.duration)).toBeCloseTo(10.5,1);
    expect(requests.length).toBeGreaterThan(0);
    expect(requests.every(path=>path.startsWith('/media/'+shot+'.'))).toBe(true);
    await dialog.locator('.gt-reel-strip button').nth(3).press('Enter');
    await expect(film).toHaveJSProperty('paused',true);
    await expect.poll(()=>film.evaluate(v=>v.seeking?-1:v.currentTime)).toBeCloseTo(5.25,1);
    await dialog.getByRole('button',{name:'Continuar'}).click();
    await expect.poll(()=>film.evaluate(v=>v.currentTime)).toBeGreaterThan(5.32);
    await dialog.getByRole('button',{name:/Pular abertura/}).click();
    await expect(launch).toBeFocused();
    await expect(film).toHaveJSProperty('paused',true);
  });
}

test('Economia de dados mantém a abertura navegável e não baixa os filmes',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}));
  const requests=[];
  page.on('request',req=>{if(/\.(webm|mp4)$/.test(new URL(req.url()).pathname))requests.push(req.url())});
  await page.goto('/');
  await page.locator('#gt-watch').click();
  const dialog=page.locator('#gt-intro');
  await expect(dialog.locator('video')).toHaveAttribute('poster','media/vale.webp');
  await dialog.locator('.gt-reel-strip button').last().click();
  await expect(dialog.locator('.gt-intro-title')).toHaveText('Eu sou o TH.');
  await page.keyboard.press('Escape');
  expect(requests).toEqual([]);
});

test('Abertura automática termina e só toca uma vez por sessão',async({page})=>{
  await page.clock.install();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>localStorage.setItem('gt-auto-intro','on'));
  await page.goto('/');
  const dialog=page.locator('#gt-intro');
  await expect(dialog).toBeVisible();
  await page.clock.fastForward(10800);
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(()=>document.body.style.overflow)).toBe('');
  expect(await page.evaluate(()=>sessionStorage.getItem('gt-intro-seen'))).toBe('1');
  await page.reload({waitUntil:'networkidle'});
  await expect(dialog).toBeHidden();
});
