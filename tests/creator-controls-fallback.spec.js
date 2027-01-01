const {test,expect}=require('@playwright/test');

for(const width of [320,1366])test('sem scripts: história pelo teclado e controles indisponíveis fora da tabulação '+width,async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width,height:640}});
  try{
    await page.goto('/');
    await page.locator('.pontos a[href="#historia"]').press('Enter');
    await expect(page.locator('#eu')).toBeInViewport();
    for(const id of ['creator-share','community-share','gt-customize','anima'])
      await expect(page.locator('#'+id)).toBeDisabled({timeout:1000});
  }finally{await page.close()}
});

for(const script of ['creator','cinematic'])test('falha isolada de '+script+' não afeta o outro grupo de ações',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/'+script+'.js?*',r=>r.abort());
  await page.route('https://**/*',r=>r.abort());
  await page.goto('/');
  for(const id of ['creator-share','community-share','gt-customize','anima']){
    const unavailable=id.includes('share')===(script==='creator');
    await expect(page.locator('#'+id)).toBeEnabled({enabled:!unavailable,timeout:1500});
  }
});
