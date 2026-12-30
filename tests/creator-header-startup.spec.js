const {test,expect}=require('@playwright/test');
for(const width of [320,390,820])test('Creator header does not move the hero when its script arrives at '+width,async({page})=>{
  await page.setViewportSize({width,height:844});
  let release;
  const hold=new Promise(resolve=>release=resolve);
  await page.route('**/creator.js?*',async route=>{await hold;await route.continue();});
  try{
    await page.goto('/',{waitUntil:'commit'});
    const hero=page.locator('main');
    await expect(hero).toBeVisible();
    // Com o script defer retido, fonts.ready pode esperar pela página inteira.
    // Carregue e confira cada fonte antes de comparar a posição do conteúdo.
    const fonts=await page.evaluate(async()=>{
      const faces=[...document.fonts];
      await Promise.all(faces.map(face=>face.load()));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      return faces.map(face=>[face.family,face.status]);
    });
    expect(fonts).toContainEqual(['Anton','loaded']);
    expect(fonts.every(([,status])=>status==='loaded')).toBe(true);
    const before=(await hero.boundingBox()).y;
    release();
    await expect(page.locator('.creator-header')).toHaveAttribute('data-menu-ready','');
    const after=(await hero.boundingBox()).y;
    console.log({width,before,after});
    expect(Math.abs(after-before)).toBeLessThanOrEqual(2);
  }finally{release();}
});

test('Creator keeps an open native menu usable while the site script arrives',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  let release;
  const hold=new Promise(resolve=>release=resolve);
  await page.route('**/creator.js?*',async route=>{await hold;await route.continue();});
  const native=page.locator('.creator-native-menu');
  const summary=native.locator('summary');
  const header=page.locator('.creator-header');
  try{
    await page.goto('/',{waitUntil:'commit'});
    await summary.press('Enter');
    const faith=native.getByRole('link',{name:'Fé',exact:true});
    await faith.focus();
    release();
    // Personalizar já funciona antes do catálogo. Aguarde o script defer do menu.
    await page.waitForLoadState('domcontentloaded');
    await page.getByRole('button',{name:'Personalizar experiência'}).click();
    await page.keyboard.press('Escape');
    await expect(header).not.toHaveAttribute('data-menu-ready','');
    await expect(faith).toBeVisible();
    await expect(page.locator('#creator-menu')).toBeHidden();
    await summary.press('Enter');
    await expect(summary).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(header).toHaveAttribute('data-menu-ready','');
    await expect(page.locator('#creator-menu')).toBeVisible();
    await expect(native).toBeHidden();
  }finally{release();}
});
