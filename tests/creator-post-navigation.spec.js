const {test,expect}=require('@playwright/test');

test('the reading shortcut goes to the matching Resenha post and focuses its heading',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {date:'2026-12-09',title:'Um dia na live',text:'Primeiro texto.'},
    {date:'2026-12-08',title:'José na Resenha',text:'O relato que o visitante escolheu.'},
  ]}));
  await page.goto('/');
  const card=page.locator('#creator-feed article').filter({has:page.getByRole('heading',{name:'José na Resenha',exact:true})});
  await card.getByRole('link',{name:/Ler na Resenha/}).press('Enter');
  await expect(page).toHaveURL(/#resenha-2026-12-08-jose-na-resenha$/);
  const heading=page.locator('#creator-posts').getByRole('heading',{name:'José na Resenha',exact:true});
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
});

test('a direct post link waits for publications to load on a short desktop viewport',async({page})=>{
  await page.setViewportSize({width:1200,height:640});
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {date:'2026-12-08',title:'José na Resenha',text:'O relato escolhido.'},
    {date:'2026-12-09',title:'Um dia na live',text:'Outro relato.'},
  ]}));
  await page.goto('/#resenha-2026-12-08-jose-na-resenha');
  const heading=page.locator('#creator-posts').getByRole('heading',{name:'José na Resenha',exact:true});
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  const header=await page.locator('.creator-header').boundingBox();
  expect((await heading.boundingBox()).y).toBeGreaterThan(header.y+header.height);
});

test('legacy posts with colliding titles still get distinct matching destinations',async({page})=>{
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {title:'José na Resenha',text:'Primeiro texto.'},
    {title:'Jose na Resenha',text:'Outro texto.'},
  ]}));
  await page.goto('/');
  const card=page.locator('#creator-feed article').filter({has:page.getByRole('heading',{name:'Jose na Resenha',exact:true})});
  await card.getByRole('link',{name:/Ler na Resenha/}).press('Enter');
  await expect(page).toHaveURL(/#resenha-jose-na-resenha-2$/);
  const heading=page.locator('#creator-posts').getByRole('heading',{name:'Jose na Resenha',exact:true});
  await expect(heading).toBeFocused();
});

test('a late post response does not steal focus from a control the visitor is already using',async({page})=>{
  let release;
  const ready=new Promise(resolve=>{release=resolve});
  await page.route('**/posts.json',async route=>{
    await ready;
    return route.fulfill({json:[{date:'2026-12-08',title:'José na Resenha',text:'Um texto.'}]});
  });
  await page.goto('/#resenha-2026-12-08-jose-na-resenha',{waitUntil:'domcontentloaded'});
  const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
  await search.fill('José');
  release();
  await expect(page.locator('#creator-posts').getByRole('heading',{name:'José na Resenha'})).toBeVisible();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('José');
});

test('a direct Resenha link opens while the live configuration is still delayed',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let release, requested=false;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/creator.json',async route=>{
    requested=true;
    await gate;
    return route.fulfill({json:{channels:{},videos:[]}});
  });
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {date:'2026-12-08',title:'José na Resenha',text:'Leitura independente da agenda.'},
  ]}));
  try {
    await page.goto('/#resenha-2026-12-08-jose-na-resenha',{waitUntil:'domcontentloaded'});
    const heading=page.locator('#creator-posts').getByRole('heading',{name:'José na Resenha'});
    await expect(heading).toBeFocused({timeout:2500});
    await expect(heading).toBeInViewport();
    expect(requested).toBe(true);
  } finally { release(); }
  await expect(page.locator('#creator-feed').getByRole('heading',{name:'José na Resenha'})).toBeVisible();
  await expect(page.locator('#creator-posts').getByRole('heading',{name:'José na Resenha'})).toBeFocused();
});

test('an expired bookmark opens the Resenha without choosing another post for the reader',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/posts.json',route=>route.fulfill({json:[
    {date:'2026-12-08',title:'Publicação disponível',text:'Uma publicação diferente.'}
  ]}));
  await page.goto('/#resenha-2026-12-07-publicacao-antiga');
  const section=page.locator('#resenha');
  const notice=section.getByText('Essa publicação não está mais neste endereço.',{exact:true});
  await expect(notice).toBeFocused();
  await expect(notice).toBeInViewport();
  await expect(section.getByRole('heading',{name:'Publicação disponível'})).toBeVisible();
  const card=page.locator('#creator-feed article').filter({hasText:'Publicação disponível'});
  await card.getByRole('link',{name:/Ler na Resenha/}).press('Enter');
  await expect(section.getByRole('heading',{name:'Publicação disponível'})).toBeFocused();
  await expect(notice).toHaveCount(0);
});

for(const code of [200,503]){
  test('um retorno atrasado da Resenha não tira a leitura depois de rolar ('+code+')',async({page})=>{
    await page.setViewportSize({width:390,height:640});
    let release;
    const gate=new Promise(resolve=>release=resolve);
    await page.route('**/posts.json',async route=>{
      await gate;
      return code===200
        ?route.fulfill({json:[{date:'2026-12-08',title:'José na Resenha',text:'Um texto.'}]})
        :route.fulfill({status:code});
    });
    await page.route('https://player.kick.com/**',route=>route.abort());
    try{
      await page.goto('/#resenha-2026-12-08-jose-na-resenha');
      await expect(page.locator('html')).toHaveClass(/quarto/);
      await page.mouse.move(155,320);
      await page.mouse.wheel(0,490);
      await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(300);
      release();
      const feedback=code===200?page.locator('#creator-posts h3'):page.getByRole('button',{name:'Tentar carregar a Resenha novamente'});
      await expect(feedback).toHaveCount(1);
      await expect(page.locator('body')).toBeFocused();
      expect(await page.locator('#resenha').evaluate(e=>e.getBoundingClientRect().top)).toBeGreaterThan(640);
    }finally{release();}
  });
}

for(const width of [320,390,1280])test('Ações de leitura e vídeo descrevem o título mesmo após filtrar em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {title:'Primeira partida'}, {title:'Segunda partida'}
  ]}));
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[
    {title:'Corte da partida',url:'https://youtu.be/abcdefghijk'},
    {title:'Outro corte',url:'https://www.tiktok.com/@ugabrielteodoro/video/123456789'}
  ]}}));
  await page.goto('/#conteudo');
  const cards=page.locator('#creator-feed article');
  await expect(cards).toHaveCount(4);
  const action=title=>cards.filter({hasText:title}).locator('.creator-card-actions').locator('a,button').first();
  for(const title of ['Primeira partida','Segunda partida','Corte da partida','Outro corte']){
    await expect(action(title)).toHaveAccessibleDescription(title,{timeout:2000});
  }
  await page.locator('#creator-search').fill('segunda');
  await expect(cards).toHaveCount(1);
  await expect(action('Segunda partida')).toHaveAccessibleDescription('Segunda partida');
  await action('Segunda partida').press('Enter');
  await expect(page.locator('#creator-posts h3').filter({hasText:'Segunda partida'})).toBeFocused();
});
