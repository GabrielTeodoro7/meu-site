const {test,expect}=require('@playwright/test');

test('reflex rhythm uses three valid rounds and resets on reload without losing the record',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{Math.random=()=>0;});
  const base=new Date('2026-12-08T18:00:00Z');
  await page.clock.install({time:base});
  await page.clock.pauseAt(new Date(+base+1000));
  await page.goto('/#gt-arcade');
  const start=page.locator('#arcade-start'), target=page.locator('#arcade-target');
  const status=page.locator('#arcade-status'), rhythm=page.locator('#arcade-rhythm');
  await expect(page.locator('#arcade-score')).toHaveText('—');
  await start.press('Enter');
  await expect(target).toBeFocused();
  await target.press('Enter');
  await expect(status).toContainText('não contou');
  await expect(rhythm).toContainText('0 de 3');
  await expect(start).toBeFocused();

  async function round(ms) {
    await start.press('Enter');
    await page.clock.runFor(1200);
    await expect(target).toHaveText('AGORA!');
    await page.clock.runFor(ms);
    await target.press('Enter');
    await expect(status).toContainText(ms+' ms.');
  }
  await round(300);
  await round(100);
  await expect(rhythm).toContainText('2 de 3');
  await round(900);
  await expect(rhythm).toContainText('300 ms (mediana');
  await round(500);
  await expect(rhythm).toContainText('500 ms (mediana');
  await expect(page.locator('#arcade-best')).toHaveText('100 ms');

  await page.reload();
  await expect(rhythm).toContainText('0 de 3');
  await expect(page.locator('#arcade-best')).toHaveText('100 ms');
});

test('reflex waits for an explicit play and reloads after a failed download',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  let requests=0;
  await page.route('**/arcade-reflex.js?*',route=>{
    requests++;
    if(requests===1)return route.abort();
    return route.continue();
  });
  await page.goto('/',{waitUntil:'networkidle'});
  expect(requests).toBe(0);
  const start=page.locator('#arcade-start'), status=page.locator('#arcade-status');
  await page.locator('#gt-arcade').scrollIntoViewIfNeeded();
  expect(requests).toBe(0);
  await start.press('Enter');
  await expect(status).toContainText('tentar novamente',{timeout:2000});
  expect(requests).toBe(1);
  await expect(start).toBeFocused();
  await start.press('Enter');
  await expect(page.locator('#arcade-target')).toBeFocused();
  expect(requests).toBe(2);
});

test('moving away while reflex loads does not start a game or steal focus',async({page})=>{
  let receive;
  const response=new Promise(resolve=>{receive=resolve});
  await page.route('**/arcade-reflex.js?*',async route=>{
    await response;
    return route.continue();
  });
  await page.goto('/#gt-arcade');
  const start=page.locator('#arcade-start'), target=page.locator('#arcade-target');
  try {
    await start.press('Enter');
    await expect(start).toHaveAttribute('aria-busy','true');
    await page.locator('#memory-start').focus();
    await expect(page.locator('#memory-start')).toBeFocused();
  }finally{receive()}
  await expect(start).not.toHaveAttribute('aria-busy','true');
  await expect(target).toBeDisabled();
  await expect(page.locator('#memory-start')).toBeFocused();
  await start.press('Enter');
  await expect(target).toBeFocused();
});

test('holding Enter does not trigger a false start or win a reflex round',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{Math.random=()=>0;});
  const base=new Date('2026-12-08T18:00:00Z');
  await page.clock.install({time:base});
  await page.clock.pauseAt(new Date(+base+1000));
  await page.goto('/#gt-arcade');
  const start=page.locator('#arcade-start'), target=page.locator('#arcade-target');
  await start.focus();
  await page.keyboard.down('Enter');
  await expect(target).toBeFocused();
  try {
    await page.keyboard.down('Enter'); // trusted repeated keydown after focus moved
    await expect(target).toHaveText('Espere…',{timeout:1500});
    await page.clock.runFor(1200);
    await expect(target).toHaveText('AGORA!');
    await page.keyboard.down('Enter');
    await expect(target).toHaveText('AGORA!',{timeout:1500});
    await expect(page.locator('#arcade-score')).toHaveText('—');
  }finally{await page.keyboard.up('Enter')}
  await page.clock.runFor(280);
  await target.press('Enter');
  await expect(page.locator('#arcade-score')).toHaveText('280 ms');
});

test('holding Enter after a download failure waits for an intentional retry',async({page})=>{
  let requests=0;
  await page.route('**/arcade-reflex.js?*',route=>{
    requests++;
    return requests===1?route.abort():route.continue();
  });
  await page.goto('/#gt-arcade');
  const start=page.locator('#arcade-start'), status=page.locator('#arcade-status');
  await start.focus();
  await page.keyboard.down('Enter');
  try {
    await expect(status).toContainText('tentar novamente');
    await page.evaluate(()=>{
      window.addEventListener('keydown',event=>{
        window.heldRetryPrevented=event.defaultPrevented;
      },{once:true});
    });
    await page.keyboard.down('Enter');
    expect(await page.evaluate(()=>window.heldRetryPrevented)).toBe(true);
    await expect(status).toContainText('tentar novamente');
    expect(requests).toBe(1);
  }finally{await page.keyboard.up('Enter')}
  await start.press('Enter');
  await expect(page.locator('#arcade-target')).toBeFocused();
  expect(requests).toBe(2);
});

test('Reflexo compares a round with your personal record without changing the ties',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{Math.random=()=>0;});
  const base=new Date('2026-12-08T18:00:00Z');
  await page.clock.install({time:base});
  await page.clock.pauseAt(new Date(+base+1000));
  await page.goto('/#gt-arcade');
  const start=page.locator('#arcade-start'),target=page.locator('#arcade-target');
  const status=page.locator('#arcade-status'),best=page.locator('#arcade-best');
  async function round(ms,text){
    await start.press('Enter');
    await expect(target).toBeFocused();
    await page.clock.runFor(1200+ms);
    await target.press('Enter');
    await expect(status).toHaveText(text,{timeout:1200});
    await expect(start).toBeFocused();
  }
  await round(320,'320 ms. Novo recorde pessoal!');
  await round(290,'290 ms. Novo recorde pessoal: 30 ms mais rápido!');
  await round(350,'350 ms. Você ficou a 60 ms do seu recorde.');
  await round(291,'291 ms. Você ficou a 1 ms do seu recorde.');
  await round(290,'290 ms. Você igualou seu recorde pessoal!');
  await expect(best).toHaveText('290 ms');
});

test('a Reflexo round can be cancelled by touch or Escape without changing the personal record',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{
    Math.random=()=>0;
    localStorage.setItem('gt-reaction-best','243');
  });
  const base=new Date('2026-12-10T18:00:00Z');
  await page.clock.install({time:base});
  await page.clock.pauseAt(new Date(+base+1000));
  await page.goto('/#gt-arcade');
  const start=page.locator('#arcade-start'), target=page.locator('#arcade-target');
  const resetMessage='Rodada cancelada. Seu recorde foi mantido.';
  await start.click();
  await expect(target).toHaveText('Espere…');
  await expect(start).toHaveAccessibleName('Cancelar rodada');
  await start.click();
  await expect(page.locator('#arcade-status')).toHaveText(resetMessage);
  await page.clock.runFor(1600);
  await expect(target).toBeDisabled();
  await expect(start).toBeFocused();
  await start.press('Enter');
  await page.clock.runFor(1200);
  await expect(target).toHaveText('AGORA!');
  await target.press('Escape');
  await expect(page.locator('#arcade-status')).toHaveText(resetMessage);
  await expect(start).toHaveAccessibleName(/Jogar/);
  await expect(start).toBeFocused();
  await expect(page.locator('#arcade-score')).toHaveText('—');
  await expect(page.locator('#arcade-best')).toHaveText('243 ms');
  await expect(page.locator('#arcade-rhythm')).toContainText('0 de 3');
  expect(await page.evaluate(()=>localStorage.getItem('gt-reaction-best'))).toBe('243');
});
