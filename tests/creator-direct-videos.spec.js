const {test,expect}=require('@playwright/test');
for(const width of [320,390,1280])for(const video of [false,true]){
  test('Atalho de vídeos prioriza '+(video?'o clipe':'os canais')+' em '+width,async({page})=>{
    await page.setViewportSize({width,height:width===320?640:800});
    if(video)await page.route('**/creator.json',r=>r.fulfill({json:{videos:[{title:'Clipe teste',url:'https://youtu.be/abcdefghijk'}]}}));
    for(const origin of ['.hero-actions','.pontos']){
      await page.goto("/?entry="+origin);
      await expect(page.locator('#creator-results')).not.toContainText('Carregando');
      await expect(page.locator('#creator-feed article').first()).toBeVisible();
      const feed=page.locator('#creator-feed');
      const link=page.locator(origin+' [data-category-link=videos]').first();
      await expect(link).toBeVisible();
      await link.press('Enter');
      await expect(page).toHaveURL(/#conteudo$/);
      await expect(page.locator('#conteudo:focus,#conteudo h2:focus')).toHaveCount(1);
      await expect(page.locator('html')).toHaveClass(/quarto/);
      const targets=video?feed.locator('.video-thumb'):feed.locator('a');
      await expect(targets).toHaveCount(video?1:2);
      for(const target of await targets.all())await expect(target).toBeInViewport({ratio:0.95,timeout:2400});
      await expect(feed.locator('iframe')).toHaveCount(0);
      await page.keyboard.press('Tab');
      await expect(page.locator('#conteudo').getByRole('button',{name:'Buscar e filtrar'})).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.locator('#creator-search')).toBeFocused();
      await expect(page.locator('[data-filter=videos]')).toHaveAttribute('aria-pressed','true');
    }
  });
}

test.describe('Toque antes da resposta do catálogo',()=>{
  test.use({hasTouch:true,viewport:{width:320,height:640}});
  for(const file of ['creator','posts'])test(file+' lento mantém os canais na primeira tela',async({page})=>{
    let release;
    const gate=new Promise(resolve=>{release=resolve});
    await page.route('**/'+file+'.json',async r=>{await gate;await r.continue()});
    await page.goto('/');
    const feed=page.locator('#creator-feed');
    try{
      await page.locator('.hero-actions [data-category-link=videos]').tap();
      await expect(page.locator('#creator-results')).toContainText('Carregando');
      await expect(feed.getByRole('link')).toHaveCount(0);
    }finally{release()}
    await expect(feed.getByRole('link')).toHaveCount(2);
    await expect(page.locator('html')).toHaveClass(/quarto/);
    for(const link of await feed.getByRole('link').all())await expect(link).toBeInViewport({ratio:0.95,timeout:2500});
  });

  test('falha não vira catálogo vazio nem apaga a busca ao recuperar',async({page})=>{
    await page.route('**/creator.json',r=>r.fulfill({status:503}),{times:1});
    await page.goto('/');
    await page.locator('.hero-actions [data-category-link=videos]').tap();
    const retry=page.getByRole('button',{name:'Tentar carregar vídeos novamente'});
    await expect(retry).toBeVisible();
    await expect(page.locator('#creator-feed')).toContainText('Parte do catálogo não carregou');
    const search=page.locator('#creator-search');
    await search.fill('reels');
    await retry.press('Enter');
    await expect(retry).toHaveCount(0);
    await expect(search).toHaveValue('reels');
    await expect(page.locator('#creator-feed a')).toHaveAttribute('href','https://www.instagram.com/ugabrielteodoro');
  });
});

test('resposta tardia não tira o foco de quem já está buscando',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/creator.json',async r=>{await gate;await r.continue()});
  await page.goto('/');
  const search=page.locator('#creator-search');
  try{
    await page.locator('.hero-actions [data-category-link=videos]').press('Enter');
    await page.getByRole('button',{name:'Buscar e filtrar'}).press('Enter');
    await search.fill('reels');
  }finally{release()}
  await expect(page.locator('#creator-feed a')).toHaveAttribute('href','https://www.instagram.com/ugabrielteodoro');
  await expect(search).toBeFocused();
  await expect(search).toBeInViewport();
  await expect(search).toHaveValue('reels');
});
