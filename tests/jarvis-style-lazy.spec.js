const {test,expect}=require('@playwright/test');

test('Jarvis defers its dialog stylesheet and retries when that download fails',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:"reduce"});
  let attempts=0;
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/jarvis-dialog.css?*',async route=>{
    attempts++;
    if(attempts===1)return route.abort();
    await gate;
    return route.continue();
  });
  await page.goto('/',{waitUntil:'networkidle'});
  const button=page.locator('#gt-bot');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  expect(attempts).toBe(0);
  await expect(button).toBeVisible();
  await expect(button).toHaveCSS('position','fixed');
  try{
    await button.press('Enter');
    await expect(button).toHaveAccessibleName(/tentar abrir/i,{timeout:1500});
    await expect(dialog).toBeHidden();
    await button.press('Enter');
    await expect.poll(()=>attempts).toBe(2);
    await expect(button).toHaveAttribute('aria-busy','true');
    await expect(dialog).toBeHidden();
  }finally{release()}
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('background-color','rgb(17, 27, 45)');
  await expect(dialog).toHaveCSS('animation-name','none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(dialog).toHaveCSS('animation-name','jarvisChatIn');
  await expect(dialog.getByLabel('Sua pergunta')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await button.press('Enter');
  await expect(dialog).toBeVisible();
  expect(attempts).toBe(2);
});

test('a slow JARVIS launch does not interrupt someone who moves on',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  let moduleRequests=0;
  await page.route('**/jarvis-chat.js?*',route=>{moduleRequests++;return route.continue()});
  await page.route('**/jarvis-dialog.css?*',async route=>{await gate;return route.continue()});
  try{
    await page.goto('/');
    const button=page.locator('#gt-bot');
    const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
    const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-busy','true');
    await search.fill('resenha');
    release();
    await expect(button).not.toHaveAttribute('aria-busy','true');
    await expect(dialog).toBeHidden();
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('resenha');
    await button.press('Enter');
    await expect(dialog).toBeVisible();
    expect(moduleRequests).toBe(1);
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  }finally{release()}
});

test('JARVIS question placeholder has readable contrast in mobile view', async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const ratio=await page.getByLabel('Sua pergunta').evaluate(input=>{
    const color = value => value.match(/[\d.]+/g).slice(0,3).map(Number);
    const luminance = channels => channels.reduce((sum,byte,i)=>{
      const x=byte/255;
      return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    },0);
    const placeholder = getComputedStyle(input,'::placeholder');
    const bg=color(getComputedStyle(input).backgroundColor);
    const raw=color(placeholder.color);
    const opacity=Number(placeholder.opacity);
    const fg=raw.map((v,i)=>v*opacity+bg[i]*(1-opacity));
    const levels=[luminance(fg),luminance(bg)].sort((a,b)=>a-b);
    return (levels[1]+.05)/(levels[0]+.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5);
});
