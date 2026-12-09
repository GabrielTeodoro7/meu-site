const {test,expect}=require('@playwright/test');

test('the Fé shortcut starts a fresh category view rather than carrying an unrelated search',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',r=>r.fulfill({json:{videos:[
    {title:'Jogo de teste',category:'games',url:'https://youtu.be/abcdefghijk'},
    {title:'Vídeo de teste da categoria Fé',category:'fe',url:'https://youtu.be/123456789ab'}
  ]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/');
  const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
  await search.fill('Jogo');
  const feed=page.locator('#creator-feed');
  await expect(feed.getByRole('heading',{name:'Jogo de teste'})).toBeVisible();
  await page.getByRole('link',{name:/Explorar vídeos de fé/i}).press('Enter');
  await expect(page).toHaveURL(/#conteudo$/);
  await expect(search).toHaveValue('');
  await expect(page.locator('[data-filter=fe]')).toHaveAttribute('aria-pressed','true');
  await expect(feed.getByRole('heading',{name:'Vídeo de teste da categoria Fé'})).toBeVisible();
  await expect(feed.getByRole('heading',{name:'Jogo de teste'})).toHaveCount(0);
  const heading=page.locator('#conteudo h2');
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  // Follow the same fragment again after returning to the Fé banner.
  const shortcut=page.getByRole('link',{name:/Explorar vídeos de fé/i});
  await shortcut.scrollIntoViewIfNeeded();
  await expect(heading).not.toBeInViewport();
  await shortcut.press('Enter');
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  await expect(page.locator('iframe')).toHaveCount(0);
});
