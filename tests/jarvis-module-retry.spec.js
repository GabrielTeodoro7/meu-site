const {test,expect}=require('@playwright/test');

test('the JARVIS launcher can recover after the first chat download fails',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let loads=0, fail;
  const waitToFail=new Promise(resolve=>{fail=resolve});
  await page.route('**/jarvis-chat.js?*',async route=>{
    if(++loads!==1)return route.continue();
    await waitToFail;
    return route.fulfill({status:503,body:'Temporary outage'});
  });
  await page.goto('/');
  expect(loads).toBe(0);
  const trigger=page.locator('#gt-bot');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-busy','true');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(()=>loads).toBe(1);
  fail();
  await expect(trigger).toHaveAccessibleName('Tentar abrir J.A.R.V.I.S. novamente');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await expect(dialog).toBeVisible();
  expect(loads).toBe(2);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toHaveAccessibleName('Conversar com J.A.R.V.I.S.');
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await expect(dialog).toBeVisible();
  expect(loads).toBe(2);
});

test.describe('touch recovery',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:844}});
  test('a second tap opens the chat after its first download fails',async({page})=>{
    let loads=0;
    await page.route('**/jarvis-chat.js?*',route=>++loads===1
      ? route.abort('internetdisconnected')
      : route.continue());
    await page.goto('/');
    const trigger=page.locator('#gt-bot');
    await trigger.tap();
    await expect(trigger).toHaveAccessibleName('Tentar abrir J.A.R.V.I.S. novamente');
    await trigger.tap();
    await expect(page.getByRole('dialog',{name:'J.A.R.V.I.S.'})).toBeVisible();
    expect(loads).toBe(2);
  });
});

for(const resource of ['jarvis-chat.js','jarvis-dialog.css']){
  test(`the launcher can retry when ${resource} never answers`,async({page})=>{
    await page.setViewportSize({width:320,height:640});
    await page.clock.install();
    let release,started,loads=0,firstURL;
    const unblock=new Promise(resolve=>release=resolve);
    const requested=new Promise(resolve=>started=resolve);
    await page.route('**/'+resource+'?*',async route=>{
      if(++loads!==1)return route.continue();
      firstURL=route.request().url();
      started();
      await unblock;
      return route.continue();
    });
    try{
      await page.goto('/');
      const button=page.locator('#gt-bot');
      const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
      await button.press('Enter');
      await requested;
      await page.clock.fastForward(9000);
      await expect(button).toHaveAccessibleName('Tentar abrir J.A.R.V.I.S. novamente',{timeout:1500});
      await expect(button).not.toHaveAttribute('aria-busy','true');
      await expect(button).toBeFocused();
      await button.press('Enter');
      await expect(dialog).toBeVisible();
      expect(loads).toBe(2);
      await page.keyboard.press('Escape');
      release();
      if(resource.endsWith('.js'))await page.evaluate(url=>import(url).then(()=>{}),firstURL);
      await expect(dialog).toBeHidden();
      await expect(page.locator('link[href*="jarvis-dialog.css"]')).toHaveCount(1);
      await expect(button).toBeFocused();
    }finally{release()}
  });
}

test('a delayed chat does not open after the visitor starts using another control',async({page})=>{
  let start,release;
  const started=new Promise(resolve=>start=resolve),wait=new Promise(resolve=>release=resolve);
  await page.route('**/jarvis-chat.js?*',async route=>{start();await wait;return route.continue()});
  await page.goto('/');
  const bot=page.locator('#gt-bot');
  try{
    await bot.click();
    await started;
    await page.getByRole('searchbox',{name:'Buscar conteúdo'}).click();
    release();
    await expect(bot).not.toHaveAttribute('aria-busy','true');
    await expect(page.getByRole('dialog',{name:'J.A.R.V.I.S.'})).toBeHidden();
    await expect(page.getByRole('searchbox',{name:'Buscar conteúdo'})).toBeFocused();
  }finally{release()}
});
