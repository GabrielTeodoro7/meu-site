const {test,expect}=require('@playwright/test');

test('Ao Vivo can recover agenda and channels without reloading or clearing a search',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let attempts=0,navigations=0,other=0;
  page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations++;});
  await page.route('https://**/*',r=>{other++;return r.abort();});
  // Direct Ao Vivo can load the independent player while the agenda is unavailable.
  await page.route(url=>url.href==='https://player.kick.com/souoth?autoplay=false&muted=true',
    r=>r.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'}));
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Uma resenha',category:'resenha'}]}));
  await page.route('**/creator.json',r=>++attempts<3?r.fulfill({status:503}):r.fulfill({json:{
    channels:{tiktok:'https://www.tiktok.com/@example'},videos:[],
    nextLive:{date:new Date(Date.now()+604800000).toISOString(),title:'Live de teste'}
  }}));
  await page.goto('/#aovivo');
  const retry=page.getByRole('button',{name:'Tentar carregar agenda e canais novamente'});
  const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
  const live=page.locator('#aovivo');
  await expect(live.getByRole('status',{name:'Agenda de lives',exact:true})).toHaveText('Agenda indisponível');
  await expect(live.getByRole('link',{name:'Abrir perfil oficial no TikTok'})).toHaveCount(1);
  const links=live.locator('#live-links a');
  await expect(links).toHaveText(['Assistir na KICK ↗','Abrir YouTube ↗','Abrir perfil oficial no TikTok ↗']);
  const offlineYouTube=links.nth(1);
  await expect(offlineYouTube).toHaveAttribute('href','https://www.youtube.com/@ugabrielteodoro');
  await expect(offlineYouTube).toHaveAttribute('rel',/noopener/);
  await expect(links.nth(2)).toHaveAttribute('href','https://www.tiktok.com/@ugabrielteodoro');
  await search.fill('uma resenha');
  await retry.press('Enter');
  await expect.poll(()=>attempts).toBe(2);
  await expect(live.getByRole('status',{name:'Agenda de lives',exact:true})).toHaveText('Agenda indisponível');
  await expect(live.getByRole('link',{name:'Abrir perfil oficial no TikTok'})).toHaveCount(1);
  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(live.getByRole('status',{name:'Agenda de lives',exact:true})).toHaveText('Próxima live agendada');
  await expect(offlineYouTube).toHaveCount(0);
  await expect(live.getByRole('link',{name:'Lives no TikTok'})).toBeFocused();
  await expect(live.getByRole('link',{name:'Abrir perfil oficial no TikTok'})).toHaveCount(0);
  await expect(live.getByRole('link',{name:'Lives no TikTok'})).toHaveAttribute('href','https://www.tiktok.com/@example');
  await expect(live.getByRole('button',{name:'Adicionar ao calendário'})).toBeVisible();
  await expect(search).toHaveValue('uma resenha');
  await expect(page.locator('#creator-feed').getByRole('heading',{name:'Uma resenha'})).toBeVisible();
  await expect(retry).toBeHidden();
  expect(navigations).toBe(1);
  expect(other).toBe(0);
});

test('recovery without a published date restores the unscheduled agenda',async({page})=>{
  let attempts=0;
  await page.route('**/creator.json',r=>++attempts===1?r.fulfill({status:503}):r.fulfill({json:{channels:{},videos:[]}}));
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo');
  await live.getByRole('button',{name:'Tentar carregar agenda e canais novamente'}).press('Enter');
  await expect(live.getByRole('status',{name:'Agenda de lives',exact:true})).toHaveText('Agenda a definir');
  await expect(live.getByRole('heading',{name:'A definir'})).toBeFocused();
  await expect(live.getByRole('button',{name:'Adicionar ao calendário'})).toBeHidden();
});

test('Melhores momentos retries a failed video catalog in place and retains the search',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let attempts=0,navigations=0;
  page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations++;});
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.route('**/creator.json',r=>++attempts<3?r.fulfill({status:503}):r.fulfill({json:{
    channels:{tiktok:'https://www.tiktok.com/@example'},
    videos:[{title:'Clipe de teste',category:'games',url:'https://www.tiktok.com/@example/video/1234'}]
  }}));
  await page.goto('/#conteudo');
  const feed=page.locator('#creator-feed');
  const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
  const retry=page.getByRole('button',{name:'Tentar carregar vídeos novamente'});
  await search.fill('Clipe');
  await expect(retry).toBeVisible();
  const box=await retry.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await retry.press('Enter');
  await expect.poll(()=>attempts).toBe(2);
  await expect(retry).not.toHaveAttribute('aria-disabled','true');
  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(feed.getByRole('heading',{name:'Clipe de teste'})).toBeVisible();
  await expect(search).toHaveValue('Clipe');
  await expect(search).toBeFocused();
  await expect(retry).toBeHidden();
  await expect(page.getByRole('button',{name:'Tentar carregar agenda e canais novamente'})).toBeHidden();
  expect(navigations).toBe(1);
});

test('o controle da agenda se recupera se o módulo de retentativa também falhar',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let configs=0, modules=0;
  await page.route('**/creator.json',r=>++configs===1?r.fulfill({status:503}):r.fulfill({json:{
    channels:{kick:'https://kick.com/souoth'},videos:[],
    nextLive:{date:new Date(Date.now()+604800000).toISOString(),title:'Live de teste'}
  }}));
  await page.route('**/live-config-retry.js?*',r=>++modules===1?r.fulfill({status:503}):r.continue());
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo');
  const retry=live.getByRole('button',{name:'Tentar carregar agenda e canais novamente'});
  await expect(live.getByRole('link',{name:'Assistir na KICK'})).toBeVisible();
  await expect(retry).toBeVisible();
  expect(modules).toBe(2);
  expect(configs).toBe(1);
  await retry.press('Enter');
  await expect(live.getByRole('status',{name:'Agenda de lives',exact:true})).toHaveText('Próxima live agendada');
  await expect(live.getByRole('link',{name:'Assistir na KICK'})).toBeFocused();
  await expect(retry).toHaveCount(0);
});

test('retomar a agenda mantém o destino do foco na tela pequena',async({page})=>{
  await page.setViewportSize({width:320,height:470});
  await page.route('https://**/*',r=>r.abort());
  let attempts=0;
  await page.route('**/creator.json',r=>++attempts===1?r.fulfill({status:503}):r.fulfill({json:{
    channels:{
      kick:'https://kick.com/souoth',
      youtube:'https://www.youtube.com/@ugabrielteodoro',
      tiktok:'https://www.tiktok.com/@ugabrielteodoro'
    },
    videos:[]
  }}));
  await page.goto('/#aovivo');
  const retry=page.getByRole('button',{name:'Tentar carregar agenda e canais novamente'});
  await retry.focus();
  await retry.evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
  await expect(retry).toBeInViewport();
  await page.keyboard.press('Enter');
  const target=page.locator('#live-links').getByRole('link',{name:'Assistir na KICK'});
  await expect(target).toBeFocused();
  await expect(target).toBeInViewport({ratio:1});
});

test('a agenda não toma o foco de quem já continuou navegando',async({page})=>{
  await page.setViewportSize({width:390,height:640});
  await page.route('https://**/*',r=>r.abort());
  let attempts=0,finish;
  const ready=new Promise(resolve=>{finish=resolve;});
  await page.route('**/creator.json',async r=>{
    if(++attempts===1)return r.fulfill({status:503});
    await ready;
    return r.fulfill({json:{channels:{kick:'https://kick.com/souoth'},videos:[]}});
  });
  await page.goto('/#aovivo');
  const retry=page.getByRole('button',{name:'Tentar carregar agenda e canais novamente'});
  await retry.press('Enter');
  const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
  try{
    await expect(retry).toHaveAttribute('aria-disabled','true');
    await search.focus();
  }finally{finish();}
  await expect(retry).toHaveCount(0);
  await expect(search).toBeFocused();
});
