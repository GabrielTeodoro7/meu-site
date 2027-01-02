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

test('agenda recupera o controle quando o primeiro módulo não termina de baixar',async({page})=>{
  await page.route('https://**/*',r=>r.abort());
  await page.clock.install();
  let modules=0,configs=0,release;
  const slow=new Promise(resolve=>release=resolve);
  await page.route('**/creator.json',r=>++configs===1?r.fulfill({status:503}):r.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/live-config-retry.js?*',async r=>{
    if(++modules===1)await slow;
    return r.continue();
  });
  try{
    await page.goto('/#aovivo',{waitUntil:'domcontentloaded'});
    await expect.poll(()=>modules).toBe(1);
    await page.clock.fastForward(4100);
    const retry=page.getByRole('button',{name:'Tentar carregar agenda e canais novamente'});
    await expect(retry).toBeVisible({timeout:1600});
    const late=page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/live-config-retry.js'));
    release();
    await late;
    await page.clock.runFor(50);
    await expect(retry).toHaveCount(1);
    expect(modules).toBe(2);
    await retry.press('Enter');
    await expect(page.getByRole('status',{name:'Agenda de lives',exact:true})).toHaveText('Agenda a definir');
    expect(configs).toBe(2);
  }finally{release()}
});

test('agenda e vídeos oferecem recarregar quando nenhuma retentativa pôde carregar',async({page})=>{
  await page.route('https://**/*',r=>r.abort());
  let configs=0;
  await page.route('**/creator.json',r=>++configs===1?r.fulfill({status:503}):r.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/live-config-retry.js?*',r=>r.fulfill({status:503}));
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo');
  const fallback=live.getByRole('button',{name:'Recarregar para tentar novamente'});
  await expect(live.locator('#live-links a')).toHaveCount(3);
  await expect(fallback).toBeVisible({timeout:1600});
  await expect(page.locator('#conteudo').getByRole('button',{name:'Recarregar para tentar novamente'})).toBeVisible();
  await fallback.press('Enter');
  await expect.poll(()=>configs).toBe(2);
  await expect(live.getByRole('status',{name:'Agenda de lives',exact:true})).toHaveText('Agenda a definir');
  expect(new URL(page.url()).hash).toBe('#aovivo');
});

for(const width of [320,390,1280])test('reconexão recupera a agenda uma vez sem perder a busca em '+width,async({page})=>{
  await page.setViewportSize({width,height:740});
  let requests=0,nav=0;
  page.on('framenavigated',f=>{if(f===page.mainFrame())nav++});
  if(width===320)await page.route('**/live-config-retry.js?*',r=>r.abort());
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/creator.json',r=>++requests===1?r.abort():r.fulfill({json:{
    channels:{kick:'https://kick.com/souoth'},videos:[],nextLive:null
  }}));
  await page.goto('/');
  const retry=page.getByRole('button',{name:width===320?'Recarregar para tentar novamente':'Tentar carregar agenda e canais novamente'}).first();
  await expect(retry).toBeAttached();
  const search=page.locator('#creator-search');
  await search.click();
  await search.fill('resenha');
  await page.evaluate(()=>{for(let i=0;i<3;i++)window.dispatchEvent(new Event('online'))});
  await expect(page.locator('#live-status')).toHaveText('Agenda a definir',{timeout:1800});
  await expect(retry).toHaveCount(0);
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('resenha');
  expect(requests).toBe(2);
  expect(nav).toBe(1);
});

for(const width of [320,390])for(const timing of ['antes','depois'])test('cenário atrasado '+timing+' de recuperar a agenda em '+width,async({page})=>{
  await page.setViewportSize({width,height:470});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://**/*',r=>r.abort());
  let release,attempts=0;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/serra/quarto.css*',async r=>{await gate;await r.continue()});
  await page.route('**/creator.json',r=>++attempts===1?r.fulfill({status:503}):r.fulfill({json:{
    channels:{kick:'https://kick.com/souoth'},videos:[]
  }}));
  await page.goto('/#aovivo',{waitUntil:'domcontentloaded'});
  const retry=page.getByRole('button',{name:'Tentar carregar agenda e canais novamente'});
  await retry.focus();
  await retry.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await expect(retry).toBeInViewport({ratio:1});
  async function mount(){
    release();
    await expect(page.locator('html')).toHaveClass(/quarto/);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  }
  if(timing==='antes'){
    await mount();
    await expect(retry).toBeFocused();
    await expect(retry).toBeInViewport({ratio:1,timeout:1200});
  }
  await page.keyboard.press('Enter');
  const target=page.locator('#live-links').getByRole('link',{name:'Assistir na KICK'});
  await expect(target).toBeFocused();
  await expect(target).toBeInViewport({ratio:1});
  if(timing==='depois'){
    await mount();
    await expect(target).toBeFocused();
    await expect(target).toBeInViewport({ratio:1,timeout:1200});
    expect(await target.evaluate(el=>el.getBoundingClientRect().top>=document.querySelector(".creator-header").getBoundingClientRect().bottom)).toBe(true);
  }
});

for(const width of [320,390])for(const timing of ['antes','depois'])test('cenário atrasado '+timing+' de recuperar vídeos em '+width,async({page})=>{
  await page.setViewportSize({width,height:470});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://**/*',r=>r.abort());
  let release,attempts=0;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/serra/quarto.css*',async r=>{await gate;await r.continue()});
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.route('**/creator.json',r=>++attempts===1?r.fulfill({status:503}):r.fulfill({json:{
    channels:{},videos:[{title:'Clipe de teste',url:'https://www.tiktok.com/@example/video/1234'}]
  }}));
  await page.goto('/#conteudo',{waitUntil:'domcontentloaded'});
  const retry=page.getByRole('button',{name:'Tentar carregar vídeos novamente'});
  const search=page.locator('#creator-search');
  await search.fill('Clipe');
  await retry.focus();
  await retry.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  async function mount(control){
    release();
    await expect(page.locator('html')).toHaveClass(/quarto/);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    await expect(control).toBeFocused();
    await expect(control).toBeInViewport({ratio:1,timeout:1200});
  }
  if(timing==='antes')await mount(retry);
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
  if(timing==='depois')await mount(search);
  await expect(search).toHaveValue('Clipe');
  await expect(search).toBeInViewport({ratio:1});
  await expect(page.getByRole('heading',{name:'Clipe de teste'})).toBeVisible();
});

for(const width of [320,390,1280])test('resposta tardia da agenda respeita rolagem sem mudança de foco em '+width,async({page})=>{
  await page.setViewportSize({width,height:600});
  await page.route('https://**/*',r=>r.abort());
  let attempts=0,release;
  const gate=new Promise(resolve=>release=resolve);
  await page.route('**/creator.json',async r=>{
    if(++attempts===1)return r.fulfill({status:503});
    await gate;
    await r.fulfill({json:{channels:{kick:'https://kick.com/souoth'},videos:[]}});
  });
  await page.goto('/');
  const retry=page.locator('#live-links + button');
  const community=page.locator('#redes');
  await expect(page.locator('html')).toHaveClass(/quarto/);
  try{
    await retry.press('Enter');
    await expect(retry).toHaveAttribute('aria-disabled','true');
    await retry.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
    await community.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(community).toBeInViewport();
    await expect(retry).not.toBeInViewport();
    await expect(retry).toBeFocused();
  }finally{release()}
  await expect(retry).toHaveCount(0);
  await expect(page.locator('#live-links a').first()).toBeFocused();
  await expect(community).toBeInViewport({timeout:1200});
});

for(const width of [320,390,1280])for(const source of ['agenda','vídeos']){
  test('reconexão automática respeita leitura longe de '+source+' em '+width,async({page})=>{
    await page.setViewportSize({width,height:600});
    await page.route('https://**/*',r=>r.abort());
    let attempts=0;
    await page.route('**/creator.json',r=>++attempts===1?r.fulfill({status:503}):r.fulfill({json:{
      channels:{kick:'https://kick.com/souoth'},videos:[]
    }}));
    await page.goto('/');
    const retry=page.locator(source==='agenda'?'#live-links + button':'#creator-results + button');
    const community=page.locator('#redes');
    await expect(page.locator('html')).toHaveClass(/quarto/);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    await retry.focus();
    await community.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(community).toBeInViewport();
    await expect(retry).not.toBeInViewport();
    await expect(retry).toBeFocused();
    await page.evaluate(()=>window.dispatchEvent(new Event('online')));
    await expect(retry).toHaveCount(0);
    await expect(page.locator(source==='agenda'?'#live-links a':'#creator-search').first()).toBeFocused();
    await expect(community).toBeInViewport({timeout:1200});
  });
}

for(const width of [320,390,1280])test('salto tardio de Ao vivo após tentar novamente respeita o canal e o Tab em '+width,async({page})=>{
  await page.setViewportSize({width,height:740});
  await page.route('https://**/*',r=>r.abort());
  let attempts=0;
  await page.route('**/creator.json',r=>++attempts===1?r.fulfill({status:503}):r.fulfill({json:{
    channels:{kick:'https://kick.com/souoth',youtube:'https://www.youtube.com/@ugabrielteodoro'},videos:[]
  }}));
  await page.goto('/#aovivo');
  await page.getByRole('button',{name:'Tentar carregar agenda e canais novamente'}).press('Enter');
  const channel=page.locator('#live-links a').first(),section=page.locator('#aovivo');
  await expect(channel).toBeFocused();
  await section.evaluate(el=>el.focus({preventScroll:true}));
  await expect(channel).toBeFocused({timeout:800});
  await page.keyboard.press('Tab');
  await expect(page.locator('#live-links a').nth(1)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(channel).toBeFocused();
  await section.evaluate(el=>el.focus({preventScroll:true}));
  await expect(section).toBeFocused();
});
