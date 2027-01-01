const {test,expect}=require('@playwright/test');

test('Creator Resenha recovers a bad response without reloading the working catalog',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let posts=0,config=0,release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/creator.json',route=>{
    config++;
    return route.fulfill({json:{channels:{},videos:[]}});
  });
  await page.route('**/posts.json',async route=>{
    if(++posts===1)return route.fulfill({json:{wrong:true}});
    await gate;
    return route.fulfill({json:[{title:'Voltou à Resenha',text:'Post de teste',category:'resenha'}]});
  });
  await page.goto('/#resenha');
  const section=page.locator('#resenha');
  const retry=section.getByRole('button',{name:'Tentar carregar a Resenha novamente'});
  try {
    await expect(section.getByText('Publicações temporariamente indisponíveis.')).toBeVisible({timeout:2500});
    await retry.press('Enter');
    await expect(retry).toHaveAttribute('aria-disabled','true');
    await retry.press('Enter');
    await expect.poll(()=>posts).toBe(2);
  }finally{release()}
  await expect(section.getByRole('heading',{name:'Voltou à Resenha'})).toBeVisible();
  await expect(section.getByRole('heading',{name:'Voltou à Resenha'})).toBeFocused();
  await expect(retry).toBeHidden();
  await expect(page.locator('#creator-feed').getByRole('heading',{name:'Voltou à Resenha'})).toBeVisible();
  expect(posts).toBe(2);
  expect(config).toBe(1);
});

test('Creator keeps Resenha retry operable after another network failure',async({page})=>{
  let posts=0;
  await page.route('**/posts.json',route=>{
    if(++posts<3)return route.fulfill({status:503});
    return route.fulfill({json:[]});
  });
  await page.goto('/#resenha');
  const section=page.locator('#resenha');
  const retry=section.getByRole('button',{name:'Tentar carregar a Resenha novamente'});
  await expect(retry).toBeVisible();
  await retry.press('Enter');
  await expect.poll(()=>posts).toBe(2);
  await expect(retry).not.toHaveAttribute('aria-disabled','true');
  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(section.getByText('Nenhuma publicação disponível no momento.')).toBeVisible();
  await expect(section.locator('#creator-posts')).toBeFocused();
  await expect(retry).toBeHidden();
  expect(posts).toBe(3);
});

test('a direct post link offers retry and recovers to the same post, not the first one',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let requests=0;
  const articleHash='#resenha-2026-12-08-segundo-relato';
  await page.route('**/posts.json', route=>{
    if(++requests===1)return route.fulfill({status:503});
    return route.fulfill({json:[
      {date:'2026-12-09',title:'Primeiro relato',text:'Outro post.'},
      {date:'2026-12-08',title:'Segundo relato',text:'O post do link original.'},
    ]});
  });
  await page.goto('/'+articleHash);
  const section=page.locator('#resenha');
  const retry=section.getByRole('button',{name:'Tentar carregar a Resenha novamente'});
  await expect(retry).toBeFocused({timeout:2000});
  await expect(retry).toBeInViewport();
  await page.keyboard.press('Enter');
  const heading=section.getByRole('heading',{name:'Segundo relato',exact:true});
  await expect(heading).toBeFocused({timeout:2500});
  await expect(heading).toBeInViewport();
  expect(new URL(page.url()).hash).toBe(articleHash);
  const header=await page.locator('.creator-header').boundingBox();
  expect((await heading.boundingBox()).y).toBeGreaterThanOrEqual(header.y+header.height);
  await expect(retry).toBeHidden();
  expect(requests).toBe(2);
});

test('a late error on a direct post link does not steal focus from search',async({page})=>{
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/posts.json',async route=>{await gate;return route.fulfill({status:503})});
  await page.goto('/#resenha-2026-12-08-segundo-relato',{waitUntil:'domcontentloaded'});
  const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
  try{await search.fill('jogos')}finally{release()}
  await expect(page.getByRole('button',{name:'Tentar carregar a Resenha novamente'})).toBeVisible();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('jogos');
});

test('Creator search retries the missing publications without losing the filter or search term',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let calls=0,release;
  const response=new Promise(resolve=>{release=resolve});
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',async route=>{
    if(++calls===1)return route.fulfill({status:503,body:'Unavailable'});
    await response;
    return route.fulfill({json:[{title:'Resenha com amigos',text:'Leitura do teste.',category:'resenha'}]});
  });
  const section=page.locator('#conteudo');
  await page.goto('/#conteudo');
  const search=section.getByRole('searchbox',{name:'Buscar conteúdo'});
  const filter=section.getByRole('button',{name:'Resenha',exact:true});
  const retry=section.getByRole('button',{name:'Tentar carregar publicações novamente'});
  const inResenha=page.locator('#resenha').getByRole('button',{name:'Tentar carregar a Resenha novamente'});
  try{
    await filter.press('Enter');
    await search.fill('AMIGOS');
    await expect(section.getByRole('status')).toContainText('Não foi possível carregar o catálogo completo.');
    await expect(retry).toBeVisible();
    expect((await retry.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await retry.press('Enter');
    await expect(retry).toHaveAttribute('aria-disabled','true');
    await expect(inResenha).toHaveAttribute('aria-disabled','true');
    await retry.press('Enter');
    await expect.poll(()=>calls).toBe(2);
  }finally{release()}
  await expect(section.getByRole('heading',{name:'Resenha com amigos'})).toBeVisible();
  await expect(section.getByRole('status')).toHaveText('Resenha: 1 resultado');
  await expect(retry).toHaveCount(0);
  await expect(inResenha).toHaveCount(0);
  await expect(search).toHaveValue('AMIGOS');
  await expect(search).toBeFocused();
  await expect(filter).toHaveAttribute('aria-pressed','true');
  expect(calls).toBe(2);
});

for(const width of [320,390,1280])test('Resenha recupera a busca na reconexão sem repetir consultas em '+width,async({page})=>{
  await page.setViewportSize({width,height:750});
  let calls=0,configs=0;
  await page.route('**/creator.json',r=>{configs++;return r.continue()});
  await page.route('**/posts.json',r=>++calls===1?r.abort():r.fulfill({json:[
    {title:'História recuperada',category:'resenha'},{title:'História extra',category:'games'}
  ]}));
  await page.goto('/');
  const search=page.locator('#creator-search');
  const retry=page.getByRole('button',{name:'Tentar carregar publicações novamente'});
  await expect(retry).toBeVisible();
  await page.locator('[data-filter="resenha"]').click();
  await search.fill('historia');
  await page.evaluate(()=>{for(let n=0;n<3;n++)window.dispatchEvent(new Event('online'))});
  await expect(page.locator('#creator-results')).toHaveText('Resenha: 1 resultado',{timeout:1800});
  await expect(search).toHaveValue('historia');
  await expect(search).toBeFocused();
  await expect(retry).toHaveCount(0);
  expect(calls).toBe(2);
  expect(configs).toBe(1);
});

test('Resenha não força retorno ao artigo ao reconectar depois de sair do botão',async({page})=>{
  let calls=0;
  await page.route('**/posts.json',r=>++calls===1?r.abort():r.fulfill({json:[{title:'Relato'}]}));
  await page.goto('/#resenha-relato');
  const retry=page.getByRole('button',{name:'Tentar carregar a Resenha novamente'});
  await expect(retry).toBeFocused();
  await retry.evaluate(b=>{b.blur();window.scrollTo({top:0,behavior:'instant'});window.dispatchEvent(new Event('online'))});
  await expect(page.locator('#resenha-relato')).toBeAttached({timeout:1800});
  await expect(page.locator('#resenha-relato')).not.toBeFocused();
  expect(await page.evaluate(()=>window.scrollY)).toBeLessThan(50);
});

for(const width of [320,390,1280])test('reconexão mantém visível o artigo aguardado pelo teclado em '+width,async({page})=>{
  await page.setViewportSize({width,height:640});
  let calls=0;
  await page.route('**/posts.json',r=>++calls===1?r.abort():r.fulfill({json:[
    ...Array.from({length:10},(_,i)=>({title:'Outro '+i,text:'Texto de teste.'})),{title:'Relato'}
  ]}));
  await page.goto('/#resenha-relato');
  const retry=page.getByRole('button',{name:'Tentar carregar a Resenha novamente'});
  await expect(retry).toBeFocused();
  await expect(retry).toBeInViewport();
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  const target=page.locator('#resenha-relato');
  await expect(target).toBeFocused();
  await expect(target).toBeInViewport({ratio:1,timeout:1500});
});

test('reconexão não arrasta quem rolou para longe sem tirar o foco',async({page})=>{
  let calls=0;
  await page.route('**/posts.json',r=>++calls===1?r.abort():r.fulfill({json:[{title:'Relato'}]}));
  await page.goto('/#resenha-relato');
  const retry=page.getByRole('button',{name:'Tentar carregar a Resenha novamente'});
  await expect(retry).toBeFocused();
  await retry.evaluate(button=>{
    window.dispatchEvent(new WheelEvent("wheel",{deltaY:-800}));
    window.scrollTo({top:0,behavior:"instant"});
    if(document.activeElement!==button||button.getBoundingClientRect().top<innerHeight)throw Error("Pré-condição de rolagem");
    window.dispatchEvent(new Event("online"));
  });
  await expect(page.locator('#resenha-relato')).toBeAttached();
  expect(await page.evaluate(()=>scrollY)).toBeLessThan(50);
});
