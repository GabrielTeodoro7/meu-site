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
  // Leave the current fragment by keyboard before positioning the shortcut.
  await page.keyboard.press('PageDown');
  await shortcut.scrollIntoViewIfNeeded();
  await expect(heading).not.toBeInViewport();
  await shortcut.press('Enter');
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('Clipes in the Creator map opens the video list rather than the text feed',async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await page.route('**/creator.json',r=>r.fulfill({json:{videos:[
    {title:'Clipe de teste',category:'games',url:'https://youtu.be/abcdefghijk'}
  ]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {title:'Resenha em texto',date:'2026-12-08',category:'resenha',text:'Conteúdo de teste.'}
  ]}));
  await page.goto('/');
  const feed=page.locator('#creator-feed');
  const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
  await expect(feed.getByRole('heading',{name:'Resenha em texto'})).toBeVisible();
  await search.fill('Resenha');
  const map=page.getByRole('navigation',{name:'O que tem por aqui'});
  await map.getByRole('link',{name:/Clipes/}).press('Enter');
  await expect(page).toHaveURL(/#conteudo$/);
  await expect(search).toHaveValue('');
  await expect(page.locator('#conteudo h2')).toBeFocused();
  await expect(page.locator('[data-filter=videos]')).toHaveAttribute('aria-pressed','true');
  await expect(feed.getByRole('heading',{name:'Clipe de teste'})).toBeVisible();
  await expect(feed.getByRole('heading',{name:'Resenha em texto'})).toHaveCount(0);
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('Clipes in an empty catalog offers TikTok without opening an embed',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({json:{
    channels:{tiktok:'https://www.tiktok.com/@exemplo'},videos:[]
  }}));
  await page.goto('/');
  await page.getByRole('navigation',{name:'O que tem por aqui'}).getByRole('link',{name:/Clipes/}).click();
  const feed=page.locator('#creator-feed');
  await expect(feed.getByRole('heading',{name:'Ainda não há vídeos aqui.'})).toBeVisible();
  await expect(feed.getByRole('link',{name:'Abrir perfil no TikTok'})).toHaveAttribute('href','https://www.tiktok.com/@exemplo');
  await expect(page.locator('iframe')).toHaveCount(0);
  await feed.getByRole('button',{name:'Ver todos os conteúdos'}).press('Enter');
  await expect(page.locator('[data-filter=todos]')).toBeFocused();
});

test('Clipes keeps the official fallback during a separate Resenha outage',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',r=>r.fulfill({json:{
    channels:{tiktok:'https://www.tiktok.com/@exemplo'},videos:[]
  }}));
  await page.route('**/posts.json',r=>r.fulfill({status:503}));
  await page.goto('/');
  await page.getByRole('navigation',{name:'O que tem por aqui'}).getByRole('link',{name:/Clipes/}).press('Enter');
  const feed=page.locator('#creator-feed');
  await expect(feed.getByText(/Parte do catálogo não carregou/)).toBeVisible();
  const fallback=feed.getByRole('link',{name:'Abrir perfil no TikTok'});
  await expect(fallback).toHaveAttribute('href','https://www.tiktok.com/@exemplo');
  expect((await fallback.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(page.getByRole('status').filter({hasText:'Não foi possível carregar o catálogo completo.'})).toHaveCount(1);
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('Clipes never substitutes a single video URL for an official profile',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({json:{
    channels:{tiktok:'https://www.tiktok.com/@exemplo/video/123'},videos:[]
  }}));
  await page.route('**/posts.json',r=>r.fulfill({status:503}));
  await page.goto('/');
  await page.locator('[data-filter=videos]').press('Enter');
  const feed=page.locator('#creator-feed');
  await expect(feed.getByRole('heading',{name:'Nenhum vídeo disponível no momento.'})).toBeVisible();
  await expect(feed.getByRole('link',{name:'Abrir perfil no TikTok'})).toHaveCount(0);
});

test('Category navigation keeps the fragment without stealing later focus',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{tiktok:'https://www.tiktok.com/@exemplo'},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/');
  await expect(page.locator('#creator-feed')).toContainText('Novos momentos a caminho.');
  await page.getByRole('navigation',{name:'O que tem por aqui'}).getByRole('link',{name:/Clipes/}).click();
  const all=page.locator('#creator-feed').getByRole('button',{name:'Ver todos os conteúdos'});
  await all.focus();
  await expect(all).toBeFocused();
  await expect(page).toHaveURL(/#conteudo$/);
  await expect(all).toBeFocused({timeout:1200});
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-filter=todos]')).toBeFocused();
});

test('rolar com o quarto carregando não volta para o link já lido',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',r=>r.fulfill({json:{videos:[
    {title:'Vídeo de teste da categoria Fé',category:'fe',url:'https://youtu.be/123456789ab'}
  ]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  let requested,release;
  const ready=new Promise(resolve=>{requested=resolve});
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/assets/serra/quarto.css?*',async route=>{
    requested();
    await gate;
    await route.continue();
  });
  try{
    await page.goto('/');
    await page.getByRole('link',{name:/Explorar vídeos de fé/i}).press('Enter');
    await ready;
    const heading=page.locator('#conteudo h2');
    await expect(heading).toBeInViewport();
    await page.mouse.move(180,370);
    await page.mouse.wheel(0,850);
    await expect(heading).not.toBeInViewport();
    release();
    await expect(page.locator('html')).toHaveClass(/\bquarto\b/);
    await expect(heading).not.toBeInViewport();
    await expect(page).toHaveURL(/#conteudo$/);
  }finally{release();}
});
