const {test,expect}=require('@playwright/test');

test('Creator: movimento real e checkbox seguem o aparelho sem salvar a pausa',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.locator('#gt-customize').click();
  const motion=page.getByRole('checkbox',{name:'Ativar animações'});
  await expect(motion).toBeChecked();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('#anima')).toHaveText('Ligar animação');
  await expect(motion).not.toBeChecked({timeout:2500});
  await page.locator('#gt-accent').selectOption('violet');
  expect(await page.evaluate(()=>localStorage.getItem('gt-motion-pref'))).toBeNull();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(motion).toBeChecked();
});

test('Creator: ligar ou parar pela caixa mantém a mesma escolha do botão',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.locator('#gt-customize').click();
  const motion=page.getByRole('checkbox',{name:'Ativar animações'}), root=page.locator('html');
  await expect(motion).not.toBeChecked({timeout:2500});
  await motion.check();
  await expect(root).toHaveAttribute('data-serra','');
  expect(await page.evaluate(()=>localStorage.getItem('gt-motion-pref'))).toBe('sempre');
  await motion.uncheck();
  await expect(root).not.toHaveAttribute('data-serra');
  expect(await page.evaluate(()=>localStorage.getItem('gt-motion-pref'))).toBe('off');
});

for(const width of [320,390,1280])test('voltar ao movimento do aparelho sem apagar a cor em '+width,async({page})=>{
  await page.setViewportSize({width,height:720});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.locator('#gt-customize').press('Enter');
  await page.locator('#gt-accent').selectOption('violet');
  const follow=page.getByRole('button',{name:'Seguir movimento do aparelho'});
  const motion=page.locator('#gt-motion-pref');
  await expect(follow).toHaveAttribute('aria-pressed','true',{timeout:1500});
  await motion.press('Space');
  await expect(follow).toHaveAttribute('aria-pressed','false');
  await page.keyboard.press('Tab');
  await expect(follow).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(follow).toHaveAttribute('aria-pressed','true');
  await expect(motion).not.toBeChecked();
  await expect(follow).toBeFocused();
  expect(await page.locator('#gt-prefs').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  expect(await page.evaluate(()=>localStorage.getItem('gt-motion-pref'))).toBeNull();
  await page.reload();
  await expect(page.locator('#gt-accent')).toHaveValue('violet');
  await expect(page.locator('#anima')).toHaveText('Ligar animação');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(page.locator('#anima')).toHaveText('Parar animação');
  await expect(page.locator('html')).toHaveAttribute('data-serra','');
});

for(const [width,height] of [[640,320],[844,390]])test('preferências em paisagem mostram todas as ações sem rolar em '+width,async({browser})=>{
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  try{
    const page=await context.newPage();
    await page.goto('/',{waitUntil:'networkidle'});
    await page.locator('#gt-customize').tap();
    const panel=page.locator('#gt-prefs');
    await expect(panel).toBeVisible();
    for(const control of ['select','input','#gt-auto','form button']){
      await expect(panel.locator(control)).toBeInViewport({ratio:.98,timeout:1200});
    }
    expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight+1)).toBe(true);
    await panel.getByRole('button',{name:'Concluir'}).tap();
    await expect(panel).not.toBeVisible();
  }finally{await context.close()}
});
