const {test,expect}=require('@playwright/test');

test('A capa usa o retrato autorizado e leva às redes e ao contato',async({page})=>{
  const urls=[];
  page.on('request',request=>urls.push(new URL(request.url()).pathname));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/pro.html',{waitUntil:'networkidle'});
  expect(urls).not.toContain('/assets/serra/summit.webp');
  expect(urls.some(url=>url.endsWith('feeds.js')||url.endsWith('pedeon.webp')||url.startsWith('/assets/pro/')&&/\.(svg|webp)$/.test(url))).toBe(false);
  const photo=page.locator('.pro-signature img');
  await expect(photo).toHaveAttribute('src','assets/serra/gabriel-branco.webp');
  expect(await photo.evaluate(i=>[i.naturalWidth,i.naturalHeight])).toEqual([1344,1228]);
  for(const area of ['.hero','#contato']){
    const group=page.locator(area);
    const redes=[['LinkedIn','https://www.linkedin.com/in/gabriel-teodoro-07718a37b'],['GitHub','https://github.com/GabrielTeodoro7']];
    if(area==='.hero')redes.push(['Instagram','https://www.instagram.com/ugabrielteodoro'],['TikTok','https://www.tiktok.com/@ugabrielteodoro']);
    for(const [name,href] of redes){
      const link=group.getByRole('link',{name,exact:true});
      await expect(link).toHaveAttribute('href',href);
      if(area!=='.hero')continue;
      await expect(link).toBeInViewport({ratio:1});
      const {width,height}=await link.boundingBox();
      expect(Math.min(width,height),name).toBeGreaterThanOrEqual(44);
    }
  }
  for(const asset of ['rotor','bolts']){
    const drawing=page.locator('.illustration img.'+asset);
    await drawing.scrollIntoViewIfNeeded();
    await expect.poll(()=>drawing.evaluate(e=>e.naturalWidth)).toBeGreaterThan(0);
  }
});

test('DEU BICHO! abre por link direto e reproduz as quatro metas para equipes sem bots',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://api.github.com/**',r=>r.abort());
  await page.goto('/pro.html#projeto-deu-bicho');
  const title=page.getByRole('heading',{name:'DEU BICHO!',exact:true});
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
  const choices=page.getByRole('group',{name:'Jogadores na equipe'});
  await choices.getByRole('radio',{name:'1'}).focus();
  for(const [i,goal] of ['7 itens','10 itens','13 itens','16 itens'].entries()){
    if(i) await page.keyboard.press('ArrowRight');
    await expect(choices.getByRole('radio',{name:String(i+1)})).toBeChecked();
    await expect(choices.locator('.loot:visible')).toHaveCount(1);
    await expect(choices.locator('.loot:visible')).toContainText(goal);
  }
  await page.locator('#repo-search').fill('unreal happyMart');
  await expect(page.locator('#featured-projects article:visible')).toHaveCount(1);
  await expect(title).toBeVisible();
});

for(const width of [320,1440]){
  test('As telas reais e a arte do jogo ampliam e devolvem o foco a '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
    await page.goto('/pro.html#projetos');
    const films=page.locator('.film a');
    await expect(films).toHaveCount(4);
    for(const link of await films.all()){
      await link.evaluate(el=>el.scrollIntoView({block:'center'}));
      await expect.poll(()=>link.evaluate(a=>[a.querySelector('img')?.naturalWidth,Number(a.dataset.largura)])
        .then(([real,declared])=>real===declared)).toBe(true);
      await link.press('Enter');
      const dialog=page.locator('#art-view');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('img')).toHaveAttribute('src',await link.evaluate(a=>a.href));
      await expect(dialog.getByRole('button',{name:/Fechar/})).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(link).toBeFocused();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
  });
}

test('O retrato continua visível e os estudos permanecem acessíveis sem JavaScript',async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:375,height:812}});
  try{
    await page.goto('/pro.html');
    await expect(page.locator('.pro-signature img')).toBeInViewport();
    await expect(page.locator('.film img')).toHaveCount(4);
    await expect(page.locator('.mesa img')).toHaveCount(1);
    await expect(page.locator('.aparelho img')).toHaveCount(4);
    await expect(page.locator('.diorama img')).toHaveCount(7);
    await page.locator('a[href="#projeto-deu-bicho"]').click();
    await expect(page.locator('#projeto-deu-bicho')).toBeInViewport();
    await page.locator('.crew input[value="3"]').check();
    await expect(page.locator('.loot:visible')).toContainText('13 itens');
  }finally{await page.close()}
});

test('A lista pública reaproveita os resumos dos quatro projetos sem depender da descrição no GitHub',async({page})=>{
  const names=['PedeON-by-GATEON','aprimore6.0','projeto-integrador','Deu-Bicho','meu-site','GabrielTeodoro7'];
  await page.route('https://api.github.com/**',route=>route.fulfill({
    json:new URL(route.request().url()).pathname.endsWith('/repos')?names.map(name=>({name,description:null})):{}
  }));
  await page.goto('/pro.html#projetos');
  const items=page.locator('#repos article');
  await expect(items).toHaveCount(names.length);
  const summaries=await page.locator('.case-summary').allTextContents();
  expect(summaries).toHaveLength(4);
  for(const [i,text] of [...summaries,'Universo GT','Meu perfil de desenvolvedor'].entries()){
    await expect(items.nth(i)).toContainText(text);
  }
});

for(const width of [320,1440]){
  test('Cada capítulo tem um movimento próprio, que volta com a rolagem, em '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.route('https://api.github.com/**',route=>route.fulfill({json:[]}));
    await page.goto('/pro.html');
    await page.evaluate(()=>document.fonts.ready);
    const go=(chapter,at)=>page.locator(chapter).evaluate(async(el,f)=>{
      const box=el.getBoundingClientRect();
      scrollBy({top:box.top+f*(box.height-innerHeight),behavior:'instant'});
      for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
    },at);
    for(const [chapter,stage,object] of [
      ['.pede','.study','.aparelho'],['.aprimore','.study','.agenda'],['.launch','.study','.rotor'],['.heist','.loja','.vermelho']
    ]){
      const read=()=>page.locator(chapter+' '+object).first().evaluate(el=>getComputedStyle(el).transform);
      await go(chapter,.42);
      // A cena fica presa enquanto acontece.
      expect(Math.abs((await page.locator(chapter+'>'+stage).boundingBox()).y)).toBeLessThanOrEqual(1);
      const first=await read();
      await go(chapter,.62);
      await expect.poll(read).not.toBe(first);
      await go(chapter,.42);
      await expect.poll(read).toBe(first);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(page.locator('body')).not.toHaveClass(/tracking/);
    for(const stage of ['.pede>.study','.launch>.study','.heist>.loja'])await expect(page.locator(stage)).not.toHaveCSS('position','sticky');
    await expect(page.locator('.pede .aparelho').first()).toHaveCSS('transform','none');
    await expect(page.locator('.heist .porta')).toBeHidden();
  });
}

test('A luz da loja acompanha a equipe escolhida e a rolagem não desfaz a escolha',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.route('https://api.github.com/**',route=>route.fulfill({json:[]}));
  await page.goto('/pro.html#projeto-deu-bicho');
  const crew=page.getByRole('group',{name:'Jogadores na equipe'});
  const light=name=>page.locator('.plano.'+name+' img').evaluate(el=>getComputedStyle(el).filter);
  await crew.getByRole('radio',{name:'2'}).focus();
  await page.keyboard.press('Space');
  await expect.poll(()=>light('verde')).toBe('none');
  expect(await light('vermelho')).toBe('none');
  expect(await light('amarelo')).toContain('brightness(0.13)');
  await page.evaluate(()=>scrollBy({top:260,behavior:'instant'}));
  await expect(crew.getByRole('radio',{name:'2'})).toBeChecked();
  await expect(crew.locator('.loot:visible')).toContainText('10 itens');
});

test('O painel de acessibilidade do Aprimore muda o capítulo e responde ao teclado',async({page})=>{
  await page.goto('/pro.html#projeto-aprimore');
  const panel=page.getByRole('group',{name:'Acessibilidade'}),stage=page.locator('.aprimore .study');
  const size=()=>page.locator('.frase').evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  const normal=await size();
  await panel.getByRole('switch',{name:'Texto grande'}).press('Space');
  await expect.poll(size).toBeGreaterThan(normal);
  await panel.getByRole('switch',{name:'Fonte para dislexia'}).press('Space');
  await expect(page.locator('.frase')).toHaveCSS('text-transform','none');
  await panel.getByRole('switch',{name:'Alto contraste'}).press('Space');
  await expect(stage).toHaveCSS('background-color','rgb(8, 21, 37)');
  await expect(stage).toHaveClass(/preview/);
  const scale=panel.getByRole('slider',{name:'Escala do texto'});
  await scale.focus();
  await page.keyboard.press('End');
  await expect(scale).toHaveValue('150');
  await expect(panel).toContainText('150%');
});

test('o link da imagem abre mesmo se o visor não carregar',async({page})=>{
  await page.setViewportSize({width:320,height:844});
  await page.route('**/assets/pro/visor.js?*',route=>route.abort());
  await page.route('https://api.github.com/**',route=>route.fulfill({json:[]}));
  await page.goto('/pro.html#projetos');
  const image=page.getByRole('link',{name:'Ampliar a tela do restaurante no PedeON'});
  await image.press('Enter');
  await expect(page).toHaveURL(/\/assets\/pro\/cenas\/pede-painel\.webp$/);
});

for(const status of [200,503]){
  test('o visor atrasado não interrompe quem voltou à busca ('+status+')',async({page})=>{
    await page.setViewportSize({width:320,height:760});
    await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
    let ready,release;
    const requested=new Promise(resolve=>ready=resolve),gate=new Promise(resolve=>release=resolve);
    await page.route('**/assets/pro/visor.js?*',async route=>{
      ready();
      await gate;
      return status===200?route.continue():route.fulfill({status});
    });
    try{
      await page.goto('/pro.html#projetos');
      const image=page.getByRole('link',{name:'Ampliar a tela do restaurante no PedeON'});
      await image.press('Enter');
      await requested;
      const search=page.locator('#repo-search');
      await search.fill('LaunchControl');
      await expect(search).toBeFocused();
      const response=page.waitForResponse(r=>r.url().includes('/assets/pro/visor.js?'));
      release();
      expect((await response).status()).toBe(status);
      await page.waitForTimeout(350);
      await expect(page).toHaveURL(/pro\.html#projetos$/);
      await expect(page.locator('#art-view')).toBeHidden();
      await expect(search).toBeFocused();
      await expect(search).toHaveValue('LaunchControl');
    }finally{release();}
  });
}
