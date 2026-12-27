const {test,expect}=require('@playwright/test');

async function stubData(page) {
  const calls={repos:0,profile:0,posts:0};
  await page.route('https://api.github.com/**',route=>{
    if(new URL(route.request().url()).pathname.endsWith('/repos')){
      calls.repos++;
      return route.fulfill({json:[{name:'LaunchControl',description:'Projeto de teste',updated_at:'2026-01-01'}]});
    }
    calls.profile++;
    return route.fulfill({json:{public_repos:1,followers:0,following:0}});
  });
  await page.route('**/posts.json',route=>{
    calls.posts++;
    return route.fulfill({json:[{title:'Publicação de teste',text:'Texto de teste'}]});
  });
  return calls;
}
test('Pro only fetches projects and posts on first use of those tabs',async({page})=>{
  const calls=await stubData(page);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/pro.html',{waitUntil:'networkidle'});
  await expect(page.locator('#panel-sobre')).toBeVisible();
  expect(calls).toEqual({repos:0,profile:0,posts:0});
  await page.locator('[data-tab=projetos]').click();
  await expect(page.locator('#repos')).toContainText('LaunchControl');
  await expect(page.locator('#github-stats')).toContainText(/repositórios públicos/i);
  await expect(page.locator('#github-stats .stat')).toHaveCount(4);
  await expect(page.locator('#github-stats-live')).toHaveCount(0);
  expect(calls).toEqual({repos:1,profile:1,posts:0});
  await page.locator('[data-tab=resenha]').click();
  await expect(page.locator('#posts')).toContainText('Publicação de teste');
  await page.locator('[data-tab=projetos]').click();
  await expect(page.locator('#repos')).toContainText('LaunchControl');
  await page.waitForLoadState('networkidle');
  expect(calls).toEqual({repos:1,profile:1,posts:1});
});
test('direct Pro link loads projects without fetching posts',async({page})=>{
  const calls=await stubData(page);
  await page.goto('/pro.html#projetos');
  await expect(page.locator('#repos')).toContainText('LaunchControl');
  await expect(page.locator('#github-stats')).toContainText(/repositórios públicos/i);
  expect(calls).toEqual({repos:1,profile:1,posts:0});
});

test('Pro shows portfolio highlights before the live GitHub list on mobile',async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await page.emulateMedia({reducedMotion:'reduce'});
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('https://api.github.com/**',async route=>{
    await gate;
    return route.fulfill({status:503,body:'Unavailable'});
  });
  try {
    await page.goto('/pro.html#projetos',{waitUntil:'domcontentloaded'});
    const panel=page.locator('#panel-projetos');
    const featured=panel.getByRole('heading',{name:'Projetos selecionados'});
    const live=panel.getByRole('heading',{name:'Repositórios do GitHub',exact:true});
    await expect(featured).toBeInViewport();
    await expect(panel.getByRole('heading',{name:'PedeON by GATEON'})).toBeInViewport();
    await expect(panel.locator('#repos')).toContainText('Carregando');
    expect((await featured.boundingBox()).y).toBeLessThan((await live.boundingBox()).y);
    await expect(panel.getByRole('searchbox',{name:'Buscar projetos'})).toBeInViewport();
  } finally { release(); }
});

test('Pro keeps selected projects reachable during an outage and retries only on request',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let attempts=0, release;
  const waitForRetry=new Promise(resolve=>{release=resolve});
  await page.route('https://api.github.com/**',async route=>{
    if(!new URL(route.request().url()).pathname.endsWith('/repos')){
      return route.fulfill({json:{public_repos:1,followers:0}});
    }
    attempts++;
    if(attempts===1)return route.fulfill({status:503,body:'Unavailable'});
    await waitForRetry;
    return route.fulfill({json:[{name:'Repositorio-de-teste',description:'Um resultado restaurado'}]});
  });
  await page.goto('/pro.html#projetos');
  const projects=page.locator('#panel-projetos'),repos=projects.locator('#repos');
  const retry=projects.getByRole('button',{name:'Tentar carregar novamente'});
  await expect(retry).toBeVisible();
  await expect(projects.getByRole('heading',{name:'Projetos selecionados'})).toBeVisible();
  expect(attempts).toBe(1);
  const menu=page.locator('#menu-toggle');
  await menu.press('Enter');
  await page.locator('[data-tab="sobre"]').press('Enter');
  await menu.press('Enter');
  await page.locator('[data-tab="projetos"]').press('Enter');
  await expect(retry).toBeVisible();
  expect(attempts).toBe(1);
  await retry.press('Enter');
  await expect(retry).toHaveAttribute('aria-disabled','true');
  await retry.press('Enter');
  await expect.poll(()=>attempts).toBe(2);
  release();
  await expect(repos.getByRole('heading',{name:'Repositorio-de-teste'})).toBeVisible();
  await expect(repos).toBeFocused();
  await expect(retry).toBeHidden();
  expect(attempts).toBe(2);
});

test('Pro keeps confirmed repository stats when the profile is unavailable',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://api.github.com/**',route=>{
    if(!new URL(route.request().url()).pathname.endsWith('/repos'))return route.fulfill({status:503,body:'Unavailable'});
    return route.fulfill({json:[
      {name:'Primeiro',language:'Java',stargazers_count:3},
      {name:'Segundo',language:'Java',stargazers_count:4},
      {name:'Terceiro',language:null,stargazers_count:0},
    ]});
  });
  await page.goto('/pro.html#projetos');
  const stats=page.locator('#github-stats');
  const metric=(label)=>stats.locator('.stat').filter({hasText:label}).getByRole('heading');
  await expect(metric('Repositórios públicos')).toHaveText('—');
  await expect(metric('Seguidores')).toHaveAccessibleName('Indisponível');
  await expect(metric('Estrelas nos repositórios listados')).toHaveText('7');
  await expect(metric('Linguagens nos repositórios listados')).toHaveText('1');
});

test('Pro treats inconsistent counts as unknown and preserves a real zero',async({page})=>{
  await page.route('https://api.github.com/**',route=>{
    if(new URL(route.request().url()).pathname.endsWith('/repos')){
      return route.fulfill({json:[{name:'Projeto-ficticio',language:'Java',stargazers_count:'3'}]});
    }
    return route.fulfill({json:{public_repos:-1,followers:0}});
  });
  await page.goto('/pro.html#projetos');
  const stats=page.locator('#github-stats');
  const metric=(label)=>stats.locator('.stat').filter({hasText:label}).getByRole('heading');
  await expect(metric('Repositórios públicos')).toHaveText('—');
  await expect(metric('Estrelas nos repositórios listados')).toHaveText('—');
  await expect(metric('Linguagens nos repositórios listados')).toHaveText('1');
  await expect(metric('Seguidores')).toHaveText('0');
});

test('Pro search matches selected projects even when the GitHub list is unavailable',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://api.github.com/**',route=>route.fulfill({status:503,body:'Unavailable'}));
  await page.goto('/pro.html#projetos');
  const panel=page.locator('#panel-projetos');
  await expect(panel.getByRole('button',{name:'Tentar carregar novamente'})).toBeVisible();
  const search=panel.getByRole('searchbox',{name:'Buscar projetos'});
  await search.fill('educacao');
  await expect(panel.getByRole('heading',{name:'Aprimore 6.0'})).toBeVisible();
  await expect(panel.getByRole('heading',{name:'LaunchControl',exact:true})).toBeHidden();
  await expect(panel.getByRole('status')).toHaveText('1 destaque encontrado. A lista do GitHub está indisponível.');
  await expect(panel.getByRole('button',{name:'Tentar carregar novamente'})).toBeVisible();
  await search.fill('');
  await expect(panel.getByRole('heading',{name:'LaunchControl',exact:true})).toBeVisible();
});

test('Pro search shows a matched repository only once when it is already selected',async({page})=>{
  await page.route('https://api.github.com/**',route=>
    new URL(route.request().url()).pathname.endsWith('/repos') ?
      route.fulfill({json:[{name:'aprimore6.0',description:'Aprimore Educação',language:'TypeScript'}]}) :
      route.fulfill({json:{public_repos:1,followers:0}})
  );
  await page.goto('/pro.html#projetos');
  const panel=page.locator('#panel-projetos');
  await expect(panel.locator('#repos article')).toHaveCount(1);
  await panel.getByRole('searchbox',{name:'Buscar projetos'}).fill('educacao');
  await expect(panel.getByRole('status')).toHaveText('1 projeto encontrado');
  await expect(panel.locator('#repos article')).toBeHidden();
  await expect(panel.getByRole('heading',{name:'Aprimore 6.0'})).toBeVisible();
});

test('Modo Pro directs visitors to the one current broadcast area',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',route=>route.fulfill({json:{
    nextLive:null,videos:[],channels:{tiktok:'https://www.tiktok.com/@ugabrielteodoro'}
  }}));
  await page.goto('/pro.html');
  await page.locator('#menu-toggle').press('Enter');
  const nav=page.getByRole('navigation',{name:'Seções do site'});
  const live=nav.getByRole('link',{name:'Ao Vivo no Creator'});
  await expect(live).toHaveAttribute('href','index.html#aovivo');
  await live.press('Enter');
  await expect(page).toHaveURL(/index\.html#aovivo$/);
  await expect(page.getByRole('link',{name:'Lives no TikTok'})).toBeVisible();
  await expect(page.locator('#live-status')).toHaveText('Agenda a definir');
});

test('old Pro live bookmarks keep a useful handoff without an outdated promise',async({page})=>{
  await page.goto('/pro.html#aovivo');
  const panel=page.getByRole('region',{name:'Ao Vivo',exact:true});
  await expect(panel).toBeVisible();
  await expect(panel).not.toContainText('Kick');
  const handoff=panel.getByRole('link',{name:'Abrir Ao Vivo no Creator'});
  await expect(handoff).toHaveAttribute('href','index.html#aovivo');
  await expect(handoff).toBeInViewport();
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.goto('/pro.html#sobre');
  await expect(panel).toBeHidden();
  await page.goto('/pro.html#aovivo');
  await expect(handoff).toBeInViewport();
});

test('a featured project bookmark opens its heading with GitHub unavailable',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://api.github.com/**',route=>route.fulfill({status:503,body:'Unavailable'}));
  await page.goto('/pro.html#projeto-launchcontrol');
  const panel=page.getByRole('region',{name:'Projetos',exact:true});
  const title=panel.getByRole('heading',{name:'LaunchControl',exact:true});
  await expect(title).toBeInViewport();
  await expect(title).toBeFocused();
  await expect(panel.getByRole('button',{name:'Tentar carregar novamente'})).toBeVisible();
  await expect(title.locator('..').getByRole('link',{name:/Ver no GitHub/})).toHaveAttribute('href','https://github.com/GabrielTeodoro7/projeto-integrador');
});

test('Sobre features direct project shortcuts and an explicit one can clear a conflicting search',async({page})=>{
  await stubData(page);
  await page.goto('/pro.html#sobre');
  const panel=page.getByRole('region',{name:'Sobre mim',exact:true});
  const shortcut=panel.getByRole('link',{name:'PedeON by GATEON'});
  await shortcut.press('Enter');
  await expect(page).toHaveURL(/#projeto-pedeon$/);
  const project=page.getByRole('region',{name:'Projetos',exact:true});
  await expect(project.getByRole('heading',{name:'PedeON by GATEON'})).toBeFocused();
  await project.getByRole('searchbox',{name:'Buscar projetos'}).fill('launchcontrol');
  await expect(project.getByRole('heading',{name:'Aprimore 6.0'})).toBeHidden();
  await page.goto('/pro.html#projeto-aprimore');
  await expect(project.getByRole('heading',{name:'Aprimore 6.0'})).toBeFocused();
  await expect(project.getByRole('searchbox',{name:'Buscar projetos'})).toHaveValue('');
});

test('Pro Resenha separates an outage from an empty list and can retry with keyboard',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let attempts=0;
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/posts.json',async route=>{
    attempts++;
    if(attempts===1)return route.fulfill({status:503,body:'Unavailable'});
    await gate;
    return route.fulfill({json:[{title:'Resenha restaurada',text:'Exemplo de teste'}]});
  });
  await page.goto('/pro.html#resenha');
  const posts=page.locator('#posts');
  const retry=page.locator('#panel-resenha').getByRole('button',{name:'Tentar carregar novamente'});
  try{
    await expect(posts).toContainText('Não consegui carregar a Resenha',{timeout:1500});
    await expect(posts).not.toContainText('Nenhuma publicação');
    await expect(retry).toBeVisible();
    await retry.press('Enter');
    await expect(retry).toHaveAttribute('aria-disabled','true');
    await retry.press('Enter');
    await expect.poll(()=>attempts).toBe(2);
  }finally{release()}
  await expect(posts.getByRole('heading',{name:'Resenha restaurada'})).toBeVisible();
  await expect(retry).toBeHidden();
  await expect(posts).toBeFocused();
  expect(attempts).toBe(2);
});

test('Pro Resenha does not ask for a retry when the confirmed list is empty',async({page})=>{
  await page.route('**/posts.json',route=>route.fulfill({json:[]}));
  await page.goto('/pro.html#resenha');
  await expect(page.locator('#posts')).toHaveText('Nenhuma publicação disponível.',{timeout:1500});
  await expect(page.locator('#posts-retry')).toBeHidden();
});

test('Pro Resenha treats an invalid file as unavailable, not empty',async({page})=>{
  await page.route('**/posts.json',route=>route.fulfill({json:[{title:'Arquivo incompleto'}]}));
  await page.goto('/pro.html#resenha');
  await expect(page.locator('#posts')).toContainText('Não consegui carregar a Resenha');
  await expect(page.locator('#posts-retry')).toBeVisible();
});

for(const [file,section,list,query,found,data] of [
  ['repos','projetos','repos','projeto de teste','Projeto de teste',[{name:'Projeto de teste',language:'Java',stargazers_count:2}]],
  ['posts.json','resenha','posts','publicação de teste','Publicação de teste',[{title:'Publicação de teste',text:'Texto de teste.'}]]
]){
  test('Pro offers recovery after '+file+' stops responding',async({page})=>{
    await page.setViewportSize({width:320,height:640});
    await page.clock.install();
    let attempts=0, release;
    const blocked=new Promise(resolve=>release=resolve);
    await page.route('https://api.github.com/users/GabrielTeodoro7',r=>r.fulfill({json:{public_repos:1,followers:0}}));
    await page.route(file==='repos'?'https://api.github.com/**/repos?*':'**/posts.json',async r=>{
      if(++attempts>1)return r.fulfill({json:data});
      await blocked;
      return r.abort().catch(()=>{});
    });
    try{
      await page.goto('/pro.html#'+section);
      const panel=page.locator('#panel-'+section),search=panel.getByRole('searchbox');
      const content=panel.locator('#'+list);
      const retry=panel.getByRole('button',{name:'Tentar carregar novamente'});
      await expect.poll(()=>attempts).toBe(1);
      await search.fill(query);
      await expect(content).toContainText('Carregando');
      await page.clock.fastForward(11000);
      await expect(retry).toBeVisible();
      await retry.press('Enter');
      await expect(content.getByRole('heading',{name:found})).toBeVisible();
      await expect(content).toBeFocused();
      await expect(search).toHaveValue(query);
      expect(attempts).toBe(2);
    }finally{release()}
  });
}

test('Pro keeps known repository stats when only the GitHub profile stalls',async({page})=>{
  await page.clock.install();
  let release,requested=false;
  const gate=new Promise(resolve=>release=resolve);
  await page.route('https://api.github.com/**/repos?*',r=>r.fulfill({
    json:[{name:'Projeto de teste',language:'Java',stargazers_count:2}]
  }));
  await page.route('https://api.github.com/users/GabrielTeodoro7',async r=>{
    requested=true;
    await gate;
    return r.abort().catch(()=>{});
  });
  try{
    await page.goto('/pro.html#projetos');
    await expect(page.locator('#repos').getByRole('heading',{name:'Projeto de teste'})).toBeVisible();
    await expect.poll(()=>requested).toBe(true);
    await page.clock.fastForward(11000);
    const stats=page.locator('#github-stats');
    const metric=label=>stats.locator('.stat').filter({hasText:label}).getByRole('heading');
    await expect(metric('Seguidores')).toHaveAccessibleName('Indisponível');
    await expect(metric('Estrelas nos repositórios listados')).toHaveText('2');
  }finally{release()}
});

test('Modo Pro recupera o módulo dos repositórios sem recarregar ou apagar a busca',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const calls=await stubData(page);
  let modules=0, navigations=0;
  page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations++;});
  await page.route('**/assets/pro/feeds.js?*',route=>++modules<=2?route.fulfill({status:503}):route.continue());
  await page.goto('/pro.html#projetos');
  const panel=page.locator('#panel-projetos');
  const search=panel.getByRole('searchbox',{name:'Buscar projetos'});
  const retry=panel.getByRole('button',{name:'Tentar carregar novamente'});
  await expect(retry).toBeVisible();
  await search.fill('LaunchControl');
  await retry.press('Enter');
  await expect.poll(()=>modules).toBe(2);
  await expect(retry).not.toHaveAttribute('aria-disabled','true');
  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(panel.locator('#repos')).toContainText('LaunchControl');
  await expect(panel.locator('#repos')).toBeFocused();
  await expect(retry).toBeHidden();
  await expect(search).toHaveValue('LaunchControl');
  expect(calls.repos).toBe(1);
  expect(navigations).toBe(1);
});
