const {test,expect}=require('@playwright/test');

for(const width of [390,767,768,1023,1280]){
  test('Creator top starts visible without an entrance delay at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/');
    const wideSheet=page.locator('link[href^="desktop-motion.css"]');
    if(width>=701)await expect.poll(()=>wideSheet.evaluate(link=>Boolean(link.sheet))).toBe(true);
    for(const selector of ['.creator-header','.creator-hero-copy','.creator-hero-copy h1','.creator-hero-copy .hero-actions','.creator-controls']){
      await expect(page.locator(selector)).toHaveCSS('animation-name','none',{timeout:1000});
      await expect(page.locator(selector)).toHaveCSS('opacity','1',{timeout:1000});
    }
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link',{name:'Pular para conteúdo'})).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link',{name:/Acompanhar as lives/})).toBeFocused();
  });
}

for(const width of [390,1280]){
  test('Creator results do not replay an entrance on search and filtering at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:844});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.route('**/creator.json',route=>route.fulfill({json:{channels:{},videos:[]}}));
    await page.route('**/posts.json',route=>route.fulfill({json:[
      {title:'Primeiro momento',text:'Teste de busca',category:'resenha'},
      {title:'Segundo momento',text:'Teste de filtro',category:'games'}
    ]}));
    await page.goto('/#conteudo');
    if(width>=701)await expect.poll(()=>page.locator('link[href^="desktop-motion.css"]').evaluate(link=>Boolean(link.sheet))).toBe(true);
    const section=page.locator('#conteudo'),feed=section.locator('#creator-feed');
    const search=section.getByRole('searchbox',{name:'Buscar conteúdo'});
    await expect(section.getByRole('status')).toHaveText('2 resultados');
    await search.fill('Primeiro');
    await expect(search).toBeFocused();
    const first=feed.getByRole('article').filter({hasText:'Primeiro momento'});
    await expect(first).toHaveCSS('animation-name','none');
    await expect(first).toHaveCSS('opacity','1');
    await search.clear();
    const games=section.getByRole('button',{name:'Games',exact:true});
    await games.press('Enter');
    await expect(games).toBeFocused();
    const second=feed.getByRole('article').filter({hasText:'Segundo momento'});
    await expect(second).toHaveCSS('animation-name','none');
    await expect(second).toHaveCSS('opacity','1');
    await expect(first).toHaveCount(0);
  });
}
