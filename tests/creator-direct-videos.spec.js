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
