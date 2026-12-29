const {test,expect}=require('@playwright/test');

test('Pro project search distinguishes loading, a partial list and confirmed results',async({page})=>{
  let unblock,complete,n=0;
  const pending=new Promise(resolve=>{unblock=resolve});
  const pendingRetry=new Promise(resolve=>{complete=resolve});
  await page.setViewportSize({width:390,height:844});
  await page.route('https://api.github.com/**',async route=>{
    if(!new URL(route.request().url()).pathname.endsWith('/repos'))return route.fulfill({json:{}});
    n++;
    if(n===1){await pending;return route.fulfill({status:503});}
    await pendingRetry;
    return route.fulfill({json:[{name:'Busca Exemplo',description:'Projeto de teste'}]});
  });
  await page.goto('/pro.html#projetos');
  const panel=page.locator('#panel-projetos');
  await panel.getByRole('searchbox').fill('Busca Exemplo');
  const hint=panel.getByRole('status');
  await expect(hint).toHaveText('Buscando também na lista do GitHub…');
  unblock();
  await expect(hint).toHaveText('Nenhum destaque corresponde. A lista do GitHub está indisponível.');
  await panel.getByRole('searchbox').fill('LaunchControl');
  await expect(hint).toHaveText('1 destaque encontrado. A lista do GitHub está indisponível.');
  await panel.getByRole('searchbox').fill('Busca Exemplo');
  await panel.getByRole('button',{name:'Tentar carregar novamente'}).click();
  await expect(hint).toHaveText('Buscando também na lista do GitHub…');
  complete();
  await expect(hint).toHaveText('1 projeto encontrado');
  await expect(panel.getByRole('heading',{name:'Busca Exemplo'})).toBeVisible();
});

test('Pro Resenha search distinguishes an unavailable list from zero matches',async({page})=>{
  let unblock,releaseSearch,n=0;
  const pending=new Promise(resolve=>{unblock=resolve});
  const searchModule=new Promise(resolve=>{releaseSearch=resolve});
  await page.route('**/search.js?*',async route=>{
    await searchModule;
    await route.continue();
  });
  await page.route('**/posts.json',async route=>{
    if(++n===1){await pending;return route.fulfill({status:503});}
    return route.fulfill({json:[{title:'Outra publicação',text:'Conteúdo de teste'}]});
  });
  try{
    await page.goto('/pro.html#resenha',{waitUntil:'domcontentloaded'});
    const panel=page.locator('#panel-resenha');
    await panel.getByRole('searchbox').fill('Não está aqui');
    const hint=panel.getByRole('status');
    await expect(hint).toHaveText('Preparando a busca…');
    releaseSearch();
    // O módulo chegou, mas a lista ainda está em trânsito.
    await expect(hint).toHaveText('Carregando publicações para a busca…');
    unblock();
    await expect(hint).toHaveText('A busca fica indisponível até a Resenha carregar.');
    await panel.getByRole('button',{name:'Tentar carregar novamente'}).click();
    await expect(hint).toHaveText('Nenhuma publicação encontrada.');
  }finally{releaseSearch();unblock()}
});
