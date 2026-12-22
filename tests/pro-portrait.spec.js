const {test,expect}=require('@playwright/test');

test('A capa usa o retrato autorizado e os dois contatos profissionais',async({page})=>{
  const urls=[];
  page.on('request',request=>urls.push(new URL(request.url()).pathname));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/pro.html',{waitUntil:'networkidle'});
  expect(urls).not.toContain('/assets/serra/summit.webp');
  expect(urls.some(url=>url.endsWith('feeds.js')||url.endsWith('pedeon.webp')||url.startsWith('/assets/pro/')&&url.endsWith('.svg'))).toBe(false);
  const photo=page.locator('.pro-signature img');
  await expect(photo).toHaveAttribute('src','assets/serra/gabriel-teodoro.webp');
  expect(await photo.evaluate(i=>[i.naturalWidth,i.naturalHeight])).toEqual([1536,1404]);
  for(const area of ['.hero','#contato']){
    const group=page.locator(area);
    for(const [name,href] of [['LinkedIn','https://www.linkedin.com/in/gabriel-teodoro-07718a37b'],['GitHub','https://github.com/GabrielTeodoro7']]){
      const link=group.getByRole('link',{name,exact:true});
      await expect(link).toHaveAttribute('href',href);
      if(area==='.hero')await expect(link).toBeInViewport({ratio:1});
    }
  }
  for(const asset of ['pencil','rotor','bolts']){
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
  test('As quatro artes ampliam e devolvem o foco a '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
    await page.goto('/pro.html#projetos');
    const films=page.locator('.film a');
    await expect(films).toHaveCount(4);
    for(const link of await films.all()){
      await link.evaluate(el=>el.scrollIntoView({block:'center'}));
      await expect.poll(()=>link.locator('img').evaluate(img=>img.naturalWidth)).toBe(1672);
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
  test('Os títulos e o enquadramento de cada projeto acompanham a ida e a volta em '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.route('https://api.github.com/**',route=>route.fulfill({json:[]}));
    await page.goto('/pro.html');
    await page.evaluate(()=>document.fonts.ready);
    const move=async(scene,offset)=>scene.evaluate(async (el,delta)=>{
      const rect=el.getBoundingClientRect();
      scrollBy(0,rect.top+rect.height/2-innerHeight*(.5-delta));
      for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
    },offset);
    const style=scene=>scene.evaluate(el=>['.film-title span','img'].map(s=>getComputedStyle(el.querySelector(s)).transform));
    const films=page.locator('.film');
    await expect(films).toHaveCount(4);
    for(const scene of await films.all()){
      await move(scene,0);
      await scene.locator('img').evaluate(img=>img.decode());
      await expect(scene.locator('.film-note')).toBeInViewport();
      const first=await style(scene);
      await move(scene,.34);
      const close=await style(scene);
      expect(close[0]).not.toEqual(first[0]);
      expect(close[1]).not.toEqual(first[1]);
      await move(scene,0);
      await expect.poll(()=>style(scene)).toEqual(first);
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(page.locator('body')).not.toHaveClass(/tracking/);
    await expect(films.last().locator('.film-frame')).toHaveCSS('position','static');
    await expect(films.last().locator('.film-title span').first()).toHaveCSS('transform','none');
  });
}
