const { test, expect } = require('@playwright/test');

test('Creator search matches Portuguese accents on a mobile keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/posts.json', route => route.fulfill({json:[
    {title:'Oração e reflexão', text:'Teste de pesquisa', category:'fe'},
    {title:'Outros momentos', text:'Resenha com amigos', category:'resenha'}
  ]}));
  await page.goto('/#conteudo');
  const search = page.locator('#creator-search');
  const feed = page.locator('#creator-feed');
  await expect(feed.getByRole('heading',{name:'Oração e reflexão'})).toBeVisible();
  await search.fill('  ORACAO  ');
  await expect(feed.getByRole('heading',{name:'Oração e reflexão'})).toBeVisible({timeout:1500});
  await expect(feed.getByRole('heading',{name:'Outros momentos'})).toHaveCount(0);
  await search.fill('REFLEXA\u0303O');
  await expect(feed.getByRole('heading',{name:'Oração e reflexão'})).toBeVisible();
  await search.clear();
  await expect(feed.getByRole('heading',{name:'Outros momentos'})).toBeVisible();
});
