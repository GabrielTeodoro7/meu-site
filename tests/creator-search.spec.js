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

test('empty video filter lets visitors return to all content with keyboard focus',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Texto da Resenha',category:'resenha'}]}));
  await page.goto('/#conteudo');
  const feed=page.locator('#creator-feed');
  await expect(feed.getByRole('heading',{name:'Texto da Resenha'})).toBeVisible();
  const filter=page.getByRole('button',{name:'Vídeos',exact:true});
  const rect=await filter.boundingBox();
  expect(rect.x).toBeGreaterThanOrEqual(0);
  expect(rect.x+rect.width).toBeLessThanOrEqual(320);
  expect(rect.height).toBeGreaterThanOrEqual(44);
  await filter.press('Enter');
  await expect(feed.getByRole('heading',{name:'Ainda não há vídeos aqui.'})).toBeVisible();
  await feed.getByRole('button',{name:'Ver todos os conteúdos'}).press('Enter');
  const all=page.getByRole('button',{name:'Tudo',exact:true});
  await expect(all).toHaveAttribute('aria-pressed','true');
  await expect(all).toBeFocused();
  await expect(feed.getByRole('heading',{name:'Texto da Resenha'})).toBeVisible();
});

test('Creator uses one result status and clears an empty search without changing the filter',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {title:'Uma resenha',category:'resenha'},{title:'Um jogo',category:'games'}
  ]}));
  await page.goto('/#conteudo');
  const section=page.locator('#conteudo'),status=section.getByRole('status'),feed=section.locator('#creator-feed');
  await expect(section.locator('[aria-live],[role="status"]')).toHaveCount(1);
  await expect(status).toHaveAttribute('aria-atomic','true');
  await expect(status).toHaveText('2 resultados');
  const games=section.getByRole('button',{name:'Games',exact:true});
  await games.press('Enter');
  await expect(status).toHaveText('Games: 1 resultado');
  const search=section.getByRole('searchbox',{name:'Buscar conteúdo'});
  await search.fill('outro termo');
  await expect(status).toHaveText('Games: Nenhum resultado para a busca.');
  await expect(feed.getByRole('heading',{name:'Nada encontrado.'})).toBeVisible();
  await feed.getByRole('button',{name:'Limpar busca'}).press('Enter');
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(games).toHaveAttribute('aria-pressed','true');
  await expect(status).toHaveText('Games: 1 resultado');
  await expect(feed.getByRole('heading',{name:'Um jogo'})).toBeVisible();
});

test('Creator does not announce zero matches as definitive with a failed catalog',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({status:503,body:'Unavailable'}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/#conteudo');
  await page.getByRole('searchbox',{name:'Buscar conteúdo'}).fill('resenha');
  await expect(page.locator('#creator-results')).toHaveText('Não foi possível carregar o catálogo completo.');
  await expect(page.locator('#creator-feed').getByRole('heading')).toHaveText('Catálogo incompleto.');
});
