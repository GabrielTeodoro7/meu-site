const {test,expect}=require('@playwright/test');

test('Pro quick search opens the Creator agenda from the keyboard',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto('/pro.html');
  await page.getByRole('button',{name:/Navegação rápida/}).press('Enter');
  const dialog=page.getByRole('dialog',{name:'Navegação rápida'});
  const search=dialog.getByRole('searchbox',{name:'Buscar seção'});
  await expect(search).toBeFocused();
  await search.fill('Ao vivo');
  await dialog.getByRole('link',{name:'Ao vivo'}).press('Enter');
  await expect(page).toHaveURL(/index\.html#aovivo$/,{timeout:1500});
  await expect(page.locator('#aovivo')).toBeInViewport();
});

test('the optional text shortcut opens the same Creator agenda',async({page})=>{
  await page.goto('/pro.html');
  await page.getByText('Atalhos por texto',{exact:true}).press('Enter');
  const input=page.getByRole('textbox',{name:'Comando'});
  await input.fill('live');
  await input.press('Enter');
  await expect(page).toHaveURL(/index\.html#aovivo$/,{timeout:1500});
});

test('keyboard selection of a local quick destination focuses its heading',async({page})=>{
  await page.route('https://api.github.com/users/GabrielTeodoro7/repos?*',r=>r.fulfill({json:[]}));
  await page.goto('/pro.html');
  await page.getByRole('button',{name:/Navegação rápida/}).press('Enter');
  await page.getByRole('searchbox',{name:'Buscar seção'}).fill('Projetos');
  await page.locator('#command-items').getByRole('button',{name:'Projetos'}).press('Enter');
  await expect(page).toHaveURL(/pro\.html#projetos$/);
  await expect(page.locator('#panel-projetos h2').first()).toBeFocused({timeout:1500});
});

test('Modo Pro applies the touch stylesheet to project links, including reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/pro.html');
  const shortcut=page.getByRole('link',{name:'PedeON by GATEON',exact:true});
  await expect(shortcut).toBeVisible();
  await expect(shortcut).toHaveCSS('-webkit-tap-highlight-color','rgba(0, 0, 0, 0)');
  await expect(shortcut).toHaveCSS('transition-duration','0.18s, 0.18s');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(shortcut).toHaveCSS('transition-duration','0s');
});

test('Modo Pro Back and Forward restore the previously opened sections',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  await page.goto('/pro.html');
  const menu=page.locator('#menu-toggle'),nav=page.locator('#site-nav');
  await menu.press('Enter');
  await nav.getByRole('button',{name:'Projetos',exact:true}).press('Enter');
  await expect(page).toHaveURL(/pro\.html#projetos$/);
  await expect(page.locator('#panel-projetos')).toBeVisible();
  await menu.press('Enter');
  await nav.getByRole('button',{name:'Conquistas',exact:true}).press('Enter');
  await expect(page.locator('#panel-conquistas')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/pro\.html#projetos$/);
  await expect(page.locator('#panel-projetos')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/pro\.html$/);
  await expect(page.locator('#panel-sobre')).toBeVisible();
  await page.goForward();
  await expect(page.locator('#panel-projetos')).toBeVisible();
});

test('Modo Pro shows sections immediately and honors the site motion setting',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  await page.addInitScript(()=>{
    localStorage.setItem('gt-motion-pref','off');
    window.panelScrolls=[];
    const scroll=Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView=function(options){
      if(this.matches('.panel'))window.panelScrolls.push(options.behavior);
      return scroll.call(this,options);
    };
  });
  await page.goto('/pro.html');
  await expect(page.locator('html')).toHaveAttribute('data-gt-motion','off');
  const nav=page.locator('#site-nav');
  await nav.getByRole('button',{name:'Conquistas',exact:true}).press('Enter');
  const panel=page.locator('#panel-conquistas');
  await expect(panel).toBeVisible();
  await expect(panel).toHaveCSS('opacity','1');
  expect(await page.evaluate(()=>window.panelScrolls)).toEqual(['instant']);
});

for(const [width,source] of [[320,'hero'],[1280,'header']]){
  test(`Pro keyboard follows the ${source} shortcut to project search at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
    await page.goto('/pro.html');
    const main=page.getByRole('main');
    const skip=page.getByRole('link',{name:'Pular para conteúdo'});
    await skip.press('Enter');
    await expect(main).toBeFocused();
    const button=source==='hero'
      ? main.locator('.hero').getByRole('button',{name:/Explorar projetos/})
      : page.getByRole('navigation',{name:'Seções do site'}).getByRole('button',{name:'Projetos',exact:true});
    await button.press('Enter');
    await expect(page).toHaveURL(/pro\.html#projetos$/);
    const section=page.getByRole('region',{name:'Projetos',exact:true});
    const heading=section.getByRole('heading',{level:2}).first();
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    await page.keyboard.press('Tab');
    await expect(section.getByRole('searchbox')).toBeFocused();
  });
}

for(const width of [320,1280]){
  test(`Pro opens with the name and controls already visible at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/pro.html');
    const hero=page.locator('.hero');
    await expect(hero.getByRole('heading',{level:1})).toBeVisible();
    await expect(hero.locator('.hero-copy')).toHaveCSS('opacity','1');
    await expect(hero.locator('.hero-copy')).toHaveCSS('animation-name','none');
    await expect(hero.locator('.pro-signature')).toHaveCSS('animation-name','none');
    await expect(hero.locator('.ring')).toHaveCount(0);
    await expect(hero.getByRole('heading',{level:1})).toBeInViewport({ratio:1});
    await expect(hero.getByRole('button',{name:/Explorar projetos/})).toBeInViewport({ratio:1});
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}

for (const width of [320,1280]){
  test(`Pro follows scrolling in both directions and stops when requested at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/pro.html');
    const hero=page.locator('.pro-signature');
    const transform=locator=>locator.evaluate(el=>getComputedStyle(el).transform);
    const original=await transform(hero);
    await page.evaluate(()=>scrollTo(0,200));
    await expect.poll(()=>transform(hero)).not.toEqual(original);
    await page.evaluate(()=>scrollTo(0,0));
    await expect.poll(()=>transform(hero)).toEqual(original);
    const planner=page.locator('.agenda');
    // A cena do Aprimore começa depois do texto. No celular ela sobe junto com ele.
    await page.locator('.aprimore').evaluate(el=>scrollBy({top:el.getBoundingClientRect().top+(el.offsetHeight-innerHeight)*.4,behavior:'instant'}));
    await expect(planner).toBeInViewport();
    await expect.poll(()=>planner.evaluate(el=>el.closest('article').style.getPropertyValue('--depth'))).not.toBe('');
    const before=await transform(planner);
    await page.evaluate(()=>scrollBy(0,112));
    await expect.poll(()=>transform(planner)).not.toEqual(before);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect.poll(()=>planner.evaluate(el=>el.closest('article').style.getPropertyValue('--depth'))).toBe('');
    const still=await transform(planner);
    await page.evaluate(()=>scrollBy(0,-112));
    await expect.poll(()=>transform(planner)).toEqual(still);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}

test('Pro project demos respond to the keyboard, reset and send no data',async({page})=>{
  const writes=[];
  page.on('request',request=>{if(request.method()!=='GET')writes.push(request.url())});
  await page.route('https://api.github.com/**',r=>r.fulfill({status:503}));
  await page.goto('/pro.html#projetos');
  for(const [action,result] of [
    ['Enviar à cozinha','A cozinha recebe'],
    ['Ativar alto contraste','Alto contraste ativo'],
    ['Consultar oficina','A oficina recebe']
  ]){
    const button=page.getByRole('button',{name:action});
    const caption=button.locator('..').locator('.demo-caption');
    const original=await caption.textContent();
    await button.press('Enter');
    const reset=page.getByRole('button',{name:'Reiniciar',exact:true});
    await expect(reset).toBeFocused();
    await expect(reset.locator('..')).toContainText(result);
    await reset.press('Enter');
    await expect(caption).toHaveText(original);
  }
  expect(writes).toEqual([]);
});

test('Pro projects, contribution links and navigation survive loss of images and scripts',async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:320,height:700}});
  try{
    await page.route('**/*.webp',r=>r.abort());
    await page.goto('/pro.html');
    await expect(page.getByRole('heading',{level:1})).toBeInViewport();
    await page.getByRole('link',{name:/Explorar projetos/}).click();
    await expect(page.locator('#panel-projetos h2')).toBeInViewport();
    await expect(page.locator('#featured-projects article')).toHaveCount(4);
    await expect(page.getByRole('link',{name:/Ver no GitHub/})).toHaveCount(4);
    await page.locator('.launch summary').press('Enter');
    await expect(page.getByRole('link',{name:'Créditos de desenvolvimento'})).toBeVisible();
    await expect(page.locator('.admin-link')).toHaveAttribute('href','index.html');
  }finally{await page.close()}
});

for (const width of [320, 1440]) {
  test('Pro opens directly even with the old opt-in saved at ' + width, async ({page}) => {
    await page.setViewportSize({width,height:760});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.addInitScript(()=>localStorage.setItem('gt-auto-intro','on'));
    const requests=[];
    page.on('request',r=>requests.push(new URL(r.url()).pathname));
    await page.goto('/pro.html',{waitUntil:'networkidle'});
    await expect(page.getByRole('heading',{level:1})).toBeInViewport();
    await expect(page.locator('#gt-replay,#gt-intro,#gt-auto-intro,dialog[open]')).toHaveCount(0);
    expect(requests.filter(path=>/cinematic-intro|\/media\//.test(path))).toEqual([]);
    await page.locator('#gt-customize').click();
    await page.locator('#gt-accent').selectOption('violet');
    await page.locator('#gt-motion-pref').uncheck();
    await page.getByRole('button',{name:'Concluir',exact:true}).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-gt-motion','off');
    await expect(page.locator('html')).toHaveAttribute('data-accent','violet');
  });
}

test('Pro preserves the animation choice before the photo module is available', async ({page}) => {
  await page.setViewportSize({width:320,height:760});
  await page.emulateMedia({reducedMotion:'no-preference'});
  let release;
  const blocked = new Promise(resolve => { release=resolve; });
  let hold=true;
  await page.route('**/assets/pro/fotos.js?*',async route=>{
    if(hold) await blocked;
    await route.continue().catch(()=>{});
  });
  await page.goto('/pro.html');
  await page.locator('#gt-customize').click();
  await page.locator('#gt-motion-pref').uncheck();
  await page.getByRole('button',{name:'Concluir',exact:true}).click();
  try {
    hold=false;
    await page.reload({waitUntil:'domcontentloaded'});
    await expect(page.locator('html')).toHaveAttribute('data-gt-motion','off');
    await expect(page.locator('#gt-motion-pref')).not.toBeChecked();
  } finally {
    release();
  }
});
