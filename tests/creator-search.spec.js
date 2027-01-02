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

test('empty catalog offers the configured TikTok profile only as an explicit link',async({page})=>{
  const tiktok='https://www.tiktok.com/@ugabrielteodoro';
  await page.setViewportSize({width:320,height:640});
  const external=[];
  await page.route('https://**/*',route=>{external.push(route.request().url());return route.abort()});
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{tiktok},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Texto da Resenha',category:'resenha'}]}));
  await page.goto('/#conteudo');
  const feed=page.locator('#creator-feed');
  await page.getByRole('button',{name:'Vídeos',exact:true}).press('Enter');
  const profile=feed.getByRole('link',{name:'Abrir perfil no TikTok'});
  await expect(profile).toHaveAttribute('href',tiktok,{timeout:1500});
  await expect(profile).toHaveAttribute('target','_blank');
  await expect(profile).toHaveAttribute('rel','noopener noreferrer');
  const rect=await profile.boundingBox();
  expect(rect.height).toBeGreaterThanOrEqual(44);
  expect(rect.x+rect.width).toBeLessThanOrEqual(320);
  expect(external.filter(url=>new URL(url).hostname.endsWith('tiktok.com'))).toEqual([]);
});

test('a clip URL is not advertised as the official TikTok profile',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{tiktok:'https://www.tiktok.com/@other/video/123456789'},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/#conteudo');
  await page.getByRole('button',{name:'Vídeos',exact:true}).press('Enter');
  const feed=page.locator('#creator-feed');
  await expect(feed.getByRole('heading',{name:'Ainda não há vídeos aqui.'})).toBeVisible();
  await expect(feed.getByRole('link',{name:'Abrir perfil no TikTok'})).toHaveCount(0);
});

test('an unavailable posts feed does not describe the video catalog as empty',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{tiktok:'https://www.tiktok.com/@ugabrielteodoro'},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({status:503,body:'Unavailable'}));
  await page.goto('/#conteudo');
  await page.getByRole('button',{name:'Vídeos',exact:true}).press('Enter');
  const feed=page.locator('#creator-feed');
  await expect(feed.getByRole('heading',{name:'Nenhum vídeo disponível no momento.'})).toBeVisible();
  await expect(feed.getByRole('heading',{name:'Ainda não há vídeos aqui.'})).toHaveCount(0);
  await expect(feed.getByRole('link',{name:'Abrir perfil no TikTok'})).toHaveAttribute('href','https://www.tiktok.com/@ugabrielteodoro');
});

test('a match outside the active filter can be found without retyping the search',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {title:'Resenha entre amigos',category:'resenha'},{title:'Um jogo',category:'games'}
  ]}));
  await page.goto('/#conteudo');
  const section=page.locator('#conteudo'),search=section.getByRole('searchbox'),feed=section.locator('#creator-feed');
  await section.getByRole('button',{name:'Games',exact:true}).press('Enter');
  await search.fill('  AMIGOS  ');
  const broaden=feed.getByRole('button',{name:'Buscar em todos os conteúdos'});
  await expect(broaden).toBeVisible();
  const box=await broaden.boundingBox();
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  await broaden.press('Enter');
  const all=section.getByRole('button',{name:'Tudo',exact:true});
  await expect(all).toBeFocused();
  await expect(all).toHaveAttribute('aria-pressed','true');
  await expect(search).toHaveValue('  AMIGOS  ');
  await expect(feed.getByRole('heading',{name:'Resenha entre amigos'})).toBeVisible();
  await expect(feed.getByRole('heading',{name:'Um jogo'})).toHaveCount(0);
  await search.fill('não existe');
  await expect(broaden).toHaveCount(0);
});

test('the content feed shows available posts while the video catalog is still loading',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/creator.json',async r=>{await gate;return r.fulfill({json:{channels:{},videos:[]}})});
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Resenha que já chegou',category:'resenha'}]}));
  await page.goto('/#conteudo',{waitUntil:'domcontentloaded'});
  const section=page.locator('#conteudo'),status=section.getByRole('status'),search=section.getByRole('searchbox');
  try{
    await expect(section.getByRole('heading',{name:'Resenha que já chegou'})).toBeVisible({timeout:2000});
    await expect(status).toHaveText('1 resultado · Carregando vídeos…');
    await search.fill('ainda sem resultado');
    await expect(status).toHaveText('Carregando vídeos…');
    await expect(section.getByRole('heading',{name:'Nada encontrado.'})).toHaveCount(0);
  }finally{release()}
  await expect(status).toHaveText('Nenhum resultado para a busca.');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('ainda sem resultado');
});

test('arriving videos do not move keyboard focus away from a publication control',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/creator.json',async r=>{await gate;return r.fulfill({json:{channels:{},videos:[
    {title:'Vídeo que chegou depois',date:'2026-12-10',url:'https://youtu.be/abcdefghijk',category:'games'}
  ]}})});
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {title:'Minha resenha',date:'2026-12-09',category:'resenha'}
  ]}));
  await page.goto('/#conteudo',{waitUntil:'domcontentloaded'});
  const feed=page.locator('#creator-feed');
  const save=feed.getByRole('button',{name:'Salvar: Minha resenha'});
  try{
    await expect(save).toBeVisible();
    await save.focus();
    await expect(save).toBeFocused();
  }finally{release()}
  await expect(feed.getByRole('heading',{name:'Vídeo que chegou depois'})).toBeVisible();
  await expect(save).toBeFocused();
  await save.press('Enter');
  await expect(save).toHaveAttribute('aria-pressed','true');
});

test('Creator search finds every word across fields in any order',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',route=>route.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',route=>route.fulfill({json:[
    {title:'Oração em família',text:'Um encontro com amigos.',category:'fe'},
    {title:'Resenha com amigos',text:'Outro encontro.',category:'resenha'}
  ]}));
  await page.goto('/#conteudo');
  const feed=page.locator('#creator-feed');
  const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
  await expect(feed.getByRole('heading',{name:'Oração em família'})).toBeVisible();
  await search.fill('  AMIGOS   ORACAO  ');
  await expect(feed.getByRole('heading',{name:'Oração em família'})).toBeVisible({timeout:3000});
  await expect(feed.getByRole('heading',{name:'Resenha com amigos'})).toHaveCount(0);
  await expect(page.locator('#creator-results')).toHaveText('1 resultado');
  await search.fill('oracao inexistente');
  await expect(feed.getByRole('heading',{name:'Nada encontrado.'})).toBeVisible();
});

test('Creator shows videos and keeps keyboard focus while the Resenha is delayed',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/posts.json',async route=>{
    await gate;
    return route.fulfill({json:[{title:'Resenha de teste',text:'Texto de teste',category:'resenha'}]});
  });
  await page.route('**/creator.json',route=>route.fulfill({json:{channels:{},videos:[
    {title:'Clipe de teste',description:'Vídeo de teste',category:'games',url:'https://youtu.be/abcDEF12345',date:'2026-01-01'}
  ]}}));
  try{
    await page.goto('/#conteudo');
    const feed=page.locator('#creator-feed'),status=page.locator('#creator-results');
    await expect(feed.getByRole('heading',{name:'Clipe de teste'})).toBeVisible();
    await expect(status).toHaveText('1 resultado · Carregando publicações…');
    const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
    await search.fill('resenha');
    await expect(status).toHaveText('Carregando publicações…');
    await expect(feed.getByRole('heading',{name:'Nada encontrado.'})).toHaveCount(0);
    await search.clear();
    const save=feed.getByRole('button',{name:'Salvar: Clipe de teste'});
    await save.focus();
    release();
    await expect(status).toHaveText('2 resultados');
    await expect(feed.getByRole('heading',{name:'Resenha de teste'})).toBeVisible();
    await expect(save).toBeFocused();
  }finally{release()}
});

test('search keeps available matches reachable and flags partial results',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',r=>r.fulfill({status:503,body:'Unavailable'}));
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Resenha entre amigos',category:'resenha'}]}));
  await page.goto('/#conteudo');
  const section=page.locator('#conteudo'),search=section.getByRole('searchbox'),status=section.getByRole('status');
  await expect(status).toHaveText('1 resultado · Catálogo incompleto.');
  await section.getByRole('button',{name:'Games',exact:true}).press('Enter');
  await search.fill('amigos');
  const broaden=section.getByRole('button',{name:'Buscar em todos os conteúdos'});
  await expect(broaden).toBeVisible();
  await broaden.press('Enter');
  await expect(section.getByRole('button',{name:'Tudo',exact:true})).toBeFocused();
  await expect(search).toHaveValue('amigos');
  await expect(section.getByRole('heading',{name:'Resenha entre amigos'})).toBeVisible();
  await expect(status).toHaveText('1 resultado · Catálogo incompleto.');
});

for(const width of [320,390,1280])test('Vídeos sem correspondência mantém canais sem enviar o termo em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  const channels={youtube:'https://www.youtube.com/@ugabrielteodoro',tiktok:'https://www.tiktok.com/@ugabrielteodoro'};
  await page.route('**/creator.json',r=>r.fulfill({json:{channels,videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/#conteudo');
  const feed=page.locator('#creator-feed'),search=page.locator('#creator-search');
  await page.locator('[data-filter="videos"]').press('Enter');
  await search.fill('meu termo privado');
  await expect(feed.getByText('Nada encontrado.')).toBeVisible();
  await expect(feed.getByRole('link')).toHaveCount(2,{timeout:2500});
  for(const href of Object.values(channels)){
    const channel=feed.locator('a[href="'+href+'"]');
    await expect(channel).toBeVisible();
    await expect(channel).toHaveAttribute('rel',/noreferrer/);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  await feed.getByRole('button',{name:'Limpar busca'}).press('Enter');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(feed.getByRole('link')).toHaveCount(2);
});

for(const width of [320,390,1280])test('Busca combina tipo, categoria e título em português em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {title:'Primeira partida',category:'games'},
    {title:'Bastidores do treino'}
  ]}));
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[
    {title:'Partida decisiva',url:'https://youtu.be/abcdefghijk',category:'games'},
    {title:'Treino da semana',url:'https://youtu.be/abcdefghijL',category:'lifestyle'}
  ]}}));
  await page.goto('/#conteudo');
  const titles=page.locator('#creator-feed h3'),search=page.locator('#creator-search');
  await expect(titles).toHaveCount(4);
  await search.fill('vídeos jogos partida');
  await expect(titles).toHaveText(['Partida decisiva'],{timeout:2000});
  await search.fill('jogo');
  await expect(titles).toHaveCount(2);
  await search.fill('VIDEO treino');
  await expect(titles).toHaveText(['Treino da semana']);
  await search.fill('resenha treino');
  await expect(titles).toHaveText(['Bastidores do treino']);
  await expect(search).toBeFocused();
});

for(const width of [320,390,1280])test('busca combina plataforma e tema pelo domínio oficial em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.route('**/creator.json',r=>r.fulfill({json:{videos:[
    {title:'Final do campeonato',category:'games',url:'https://youtu.be/abc123DEF45?si=tiktok'},
    {title:'Treino',url:'https://www.youtube.com/shorts/abc123DEF46'},
    {title:'Bastidores',url:'https://www.tiktok.com/@teste/video/123'},
    {title:'Partida',url:'https://kick.com/teste'},
    {title:'Viagem',url:'https://www.instagram.com/reel/teste/'}
  ]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {title:'Fora do catálogo',url:'https://youtube.com.example.org/teste'},
    {title:'História',url:'https://www.twitch.tv/teste'}
  ]}));
  await page.goto('/#conteudo');
  const search=page.locator('#creator-search');
  const titles=page.locator('#creator-feed article h3');
  await expect(titles).toHaveCount(7);
  for(const [term,expected] of [
    ['YT jogos','Final do campeonato'],['You Tube treino','Treino'],['Tik Tok?','Bastidores'],['Insta','Viagem'],['@souoth','Partida'],
    ['YouTube jogos','Final do campeonato'],['youtube treino','Treino'],
    ['tiktok','Bastidores'],['kick','Partida'],['instagram','Viagem'],['twitch','História']
  ]){
    await search.fill(term);
    await expect(titles).toHaveText([expected],{timeout:1200});
  }
  await expect(page.locator('#watch-player iframe')).toHaveCount(0);
});

for(const width of [320,390,1280])test('busca geral vazia oferece apenas a rede pedida sem enviar a consulta em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/#conteudo');
  const feed=page.locator('#creator-feed'),search=page.locator('#creator-search');
  await search.click();
  await expect(page.locator('#creator-results')).toHaveText('Nenhum conteúdo nesta lista.');
  for(const [term,href] of [
    ['KICK','https://kick.com/souoth'],['YouTube','https://www.youtube.com/@ugabrielteodoro'],
    ['TikTok','https://www.tiktok.com/@ugabrielteodoro'],['Instagram','https://www.instagram.com/ugabrielteodoro']
  ]){
    await search.fill('assunto privado '+term+' '+term);
    const link=feed.getByRole('link');
    await expect(link).toHaveCount(1,{timeout:1500});
    await expect(link).toHaveAttribute('href',href);
    await expect(link).toHaveAttribute('rel','noopener noreferrer');
    await expect(link).toHaveAccessibleName(new RegExp(term));
    await expect(search).toBeFocused();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
  await search.fill('kickbox');
  await expect(feed.getByRole('link')).toHaveCount(0);
  await feed.getByRole('button',{name:'Limpar busca'}).press('Enter');
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
});

for(const width of [320,390,1280])test('busca por live sem resultados leva à agenda em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.route('https://player.kick.com/**',r=>r.fulfill({body:'teste'}));
  await page.goto('/#conteudo');
  const input=page.locator('#creator-search'),feed=page.locator('#creator-feed');
  await expect(page.locator('#creator-results')).toHaveText('Nenhum conteúdo nesta lista.');
  const agenda=feed.getByRole('link',{name:'Agenda e canais'});
  await input.fill('livestreamer');
  await expect(agenda).toHaveCount(0);
  for(const term of ['lives','transmissão','ao   vivo','live KICK']){
    await input.fill(term);
    await expect(agenda).toHaveAttribute('href','#aovivo',{timeout:1500});
    await expect(input).toBeFocused();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
  await expect(feed.locator('a[href="https://kick.com/souoth"]')).toHaveCount(1);
  await agenda.press('Enter');
  await expect(page.locator('#aovivo')).toBeFocused();
  await expect(page).toHaveURL(/#aovivo$/);
  await expect(input).toHaveValue('live KICK');
});

for(const width of [320,390,1280])test('busca por formato distingue Shorts, Reels e clipes da KICK em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.route('**/creator.json',r=>r.fulfill({json:{videos:[
    {title:'Treino curto',url:'https://www.youtube.com/shorts/abc123DEF46?feature=share'},
    {title:'Treino completo',url:'https://youtu.be/abc123DEF45?next=/shorts/123'},
    {title:'Treino na rua',url:'https://www.instagram.com/reel/abc123/'},
    {title:'Final da partida',url:'https://kick.com/souoth/clips/clip_123'},
    {title:'Outro canal',url:'https://kick.com/shorts/abc'},
    {title:'Perfil',url:'https://www.instagram.com/reel/'}
  ]}}));
  await page.goto('/#conteudo');
  const search=page.locator('#creator-search'), titles=page.locator('#creator-feed article h3');
  await expect(titles).toHaveCount(6);
  for(const [term,expected] of [['Clipes, KICK!','Final da partida'],['SHORTS treino','Treino curto'],['reels','Treino na rua'],['clipes kick','Final da partida'],['clip partida','Final da partida']]){
    await search.fill(term);
    await expect(titles).toHaveText([expected],{timeout:1600});
    await expect(search).toBeFocused();
  }
  await expect(page.locator('#watch-player iframe')).toHaveCount(0);
});

test('formatos sem resultado apontam ao perfil oficial sem transmitir a busca',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/#conteudo');
  const search=page.locator('#creator-search'), links=page.locator('#creator-feed a');
  await search.click();
  await expect(page.locator('#creator-results')).toHaveText('Nenhum conteúdo nesta lista.');
  for(const [term,href] of [['shorts treino','https://www.youtube.com/@ugabrielteodoro'],['reels','https://www.instagram.com/ugabrielteodoro'],['clipes','https://kick.com/souoth'],['clipes tiktok','https://www.tiktok.com/@ugabrielteodoro']]){
    await search.fill(term);
    await expect(links).toHaveCount(1,{timeout:1500});
    await expect(links).toHaveAttribute('href',href);
    await expect(links).toHaveAttribute('rel','noopener noreferrer');
    await expect(search).toBeFocused();
  }
});

for(const width of [320,390,1280])test('Vídeos respeita o formato e a rede solicitada em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/#conteudo');
  const search=page.locator('#creator-search'),feed=page.locator('#creator-feed');
  await page.locator('[data-filter="videos"]').press('Enter');
  await expect(feed.getByRole('link')).toHaveCount(2);
  for(const [term,href] of [['KICK?','https://kick.com/souoth'],['reels','https://www.instagram.com/ugabrielteodoro'],['clipes','https://kick.com/souoth'],['clipes tiktok','https://www.tiktok.com/@ugabrielteodoro'],['shorts','https://www.youtube.com/@ugabrielteodoro']]){
    await search.fill(term);
    await expect(feed.getByRole('link')).toHaveCount(1,{timeout:1800});
    await expect(feed.getByRole('link')).toHaveAttribute('href',href);
    await expect(feed.getByRole('link')).toHaveAttribute('rel','noopener noreferrer');
    await expect(search).toBeFocused();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
  await feed.getByRole('button',{name:'Limpar busca'}).press('Enter');
  await expect(search).toBeFocused();
  await expect(feed.getByRole('link')).toHaveCount(2);
});

test('Vídeos não troca um perfil indisponível por outra rede',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{youtube:'https://www.youtube.com/@ugabrielteodoro'},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/#conteudo');
  await page.locator('[data-filter="videos"]').press('Enter');
  const feed=page.locator('#creator-feed');
  await expect(feed.getByRole('link')).toHaveCount(1);
  await page.locator('#creator-search').fill('reels');
  await expect(feed.getByRole('button',{name:'Limpar busca'})).toBeVisible();
  await expect(feed.getByRole('link')).toHaveCount(0);
});

for(const width of [320,390,1280])test('Vídeos leva à agenda quando a busca por live não encontra clipes em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.route('https://player.kick.com/**',r=>r.fulfill({body:'teste'}));
  await page.goto('/#conteudo');
  const input=page.locator('#creator-search'),feed=page.locator('#creator-feed');
  const videos=page.locator('[data-filter="videos"]');
  await videos.press('Enter');
  await expect(feed.getByRole('link')).toHaveCount(2);
  const agenda=feed.getByRole('link',{name:'Agenda e canais'});
  await input.fill('livestreamer');
  await expect(agenda).toHaveCount(0);
  for(const term of ['live','ao vivo','transmissões','livestream']){
    await input.fill(term);
    await expect(agenda).toHaveAttribute('href','#aovivo',{timeout:1500});
    await expect(feed.getByRole('link')).toHaveCount(1);
    await expect(input).toBeFocused();
  }
  await input.fill('live KICK');
  await expect(feed.getByRole('link')).toHaveCount(2);
  await expect(feed.locator('a[href="https://kick.com/souoth"]')).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  await agenda.press('Enter');
  await expect(page.locator('#aovivo')).toBeFocused();
  await expect(page).toHaveURL(/#aovivo$/);
  await expect(input).toHaveValue('live KICK');
  await expect(videos).toHaveAttribute('aria-pressed','true');
});

test('atalhos de rede social na busca só usam termos completos e links oficiais',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/#conteudo');
  const search=page.locator('#creator-search'),links=page.locator('#creator-feed a');
  await expect(page.locator('#creator-results')).toHaveText('Nenhum conteúdo nesta lista.');
  for(const [term,href] of [
    ['YT','https://www.youtube.com/@ugabrielteodoro'],['Insta','https://www.instagram.com/ugabrielteodoro'],
    ['Tik   Tok','https://www.tiktok.com/@ugabrielteodoro'],['souoth','https://kick.com/souoth']
  ]){
    const query='assunto privado '+term+'?';
    await search.fill(query);
    await expect(links).toHaveCount(1,{timeout:1200});
    await expect(links).toHaveAttribute('href',href);
    await expect(search).toHaveValue(query);
    await expect(search).toBeFocused();
  }
  await search.fill('instante ytube souoth2');
  await expect(links).toHaveCount(0);
});

for(const width of [320,390,1280])test('perfil compartilhado mostra canais oficiais sem desviar a busca em '+width,async({page})=>{
  await page.setViewportSize({width,height:740});
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/#conteudo');
  const search=page.locator('#creator-search'),links=page.locator('#creator-feed a');
  await expect(page.locator('#creator-results')).toHaveText('Nenhum conteúdo nesta lista.');
  await search.click();
  await search.fill('@UGabrielTeodoro?');
  await expect(links).toHaveCount(3,{timeout:1500});
  expect(await links.evaluateAll(nodes=>nodes.map(a=>a.href).sort())).toEqual([
    'https://www.instagram.com/ugabrielteodoro','https://www.tiktok.com/@ugabrielteodoro','https://www.youtube.com/@ugabrielteodoro'
  ]);
  await expect(search).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  await search.fill('Insta @ugabrielteodoro');
  await expect(links).toHaveCount(1);
  await expect(links).toHaveAttribute('href','https://www.instagram.com/ugabrielteodoro');
  await search.fill('@ugabrielteodoro2');
  await expect(links).toHaveCount(0);
});

test('salto tardio da âncora não interrompe a digitação nem prende o Tab',async({page})=>{
  await page.setViewportSize({width:1280,height:740});
  await page.route('https://**/*',r=>r.abort());
  await page.goto('/#conteudo');
  const search=page.locator('#creator-search');
  await search.click();
  await search.pressSequentially('res');
  // Reproduz a transferência para a seção feita pelo WebKit após a entrada.
  await page.locator('#conteudo').evaluate(el=>el.focus());
  await page.keyboard.type('enha');
  await expect(search).toHaveValue('resenha',{timeout:1200});
  await search.press('Tab');
  await expect(search).not.toBeFocused();
  await page.locator('#conteudo').evaluate(el=>el.focus());
  await expect(page.locator('#conteudo')).toBeFocused();
});
