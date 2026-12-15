const {test,expect}=require('@playwright/test');
for(const width of [320,375,390,430,768,1024,1440,1920,2560]){
  test('Horizonte '+width,async({page})=>{
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.setViewportSize({width,height:width<500?Math.round(width*2.12):width===768?1024:width<=1024?768:960});
    await page.goto('/assets/horizonte/');
    await expect(page.locator('#posts article').first()).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    // Capturas compactas só na branch de revisão visual, com conteúdo público.
    if(process.env.GITHUB_HEAD_REF==='feature/th-horizonte-9ce468e' && [390,1440].includes(width)){
      const jpeg=await page.screenshot({type:'jpeg',quality:55});
      console.log('HORIZONTE'+width+'_'+jpeg.toString('base64')+'_FIM');
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    await page.locator('#next').click();
    await expect(page.locator('#title')).toHaveText('Na live');
    await page.locator('#next').click();
    await expect(page.locator('#title')).toHaveText('GATEON');
    await page.locator('#guide').click();
    await page.locator('input').fill('PedeON');
    await page.keyboard.press('Enter');
    await expect(page.locator('#reply')).toContainText('restaurantes');
    await page.keyboard.press('Escape');
    await page.locator('#watch').click();
    await expect(page.locator('#line')).toHaveText('Universo GT');
    await page.keyboard.press('Escape');
    await page.locator('#go').click();
    await expect(page).toHaveURL(/#pro$/);
    expect(errors).toEqual([]);
  });
}

test('Câmera, navegação por teclado e conteúdo de texto',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:390,height:844});
  await page.route('**/posts.json',route=>route.fulfill({json:[{date:'2026-12-15',title:'Teste',text:'<b>leitura</b>'}]}));
  await page.goto('/assets/horizonte/');
  await expect(page.locator('article p')).toHaveText('<b>leitura</b>');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.locator('#toggle').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#toggle')).toBeFocused();
  await page.locator('#watch').click();
  await expect(page.locator('#line')).toHaveText('Entre amigos.');
  await expect(page.locator('#line')).toHaveText('Dentro e fora do jogo.');
  await page.keyboard.press('Escape');
  await expect(page.locator('#watch')).toBeFocused();
});
