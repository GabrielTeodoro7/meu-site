const {test,expect}=require('@playwright/test');
const still=page=>page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
for (const width of [320,1280]){
  test('official player is requested on approach, not at page load, '+width,async({page})=>{
    await page.setViewportSize({width,height:700});
    // Exercise the player observer independently of the separate AV/3D benchmarks.
    await still(page);
    const requests=[];
    await page.route('https://player.kick.com/**',route=>{
      requests.push(route.request().url());
      return route.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'});
    });
    await page.goto('/',{waitUntil:'networkidle'});
    expect(requests).toEqual([]);
    await expect(page.locator('iframe')).toHaveCount(0);
    await page.locator('#aovivo').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    const frame=page.locator('#aovivo iframe');
    await expect(frame).toHaveAttribute('src','https://player.kick.com/souoth?autoplay=false&muted=true');
    await frame.scrollIntoViewIfNeeded();
    await expect(frame.contentFrame().getByText('Player de teste')).toBeVisible();
    await expect(frame).toHaveAttribute('referrerpolicy','no-referrer');
    await expect(page.getByRole('link',{name:'Abrir o canal na KICK'})).toHaveAttribute('href','https://kick.com/souoth');
    await expect(page.locator('#live-status')).toHaveText('Agenda a definir');
    expect(requests).toHaveLength(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}

test('direct Ao Vivo URL prepares the real KICK player without autoplay',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await still(page);
  await page.route('https://player.kick.com/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<p>Player de teste</p>'}));
  await page.goto('/#aovivo');
  await expect(page.locator('#aovivo iframe')).toHaveAttribute('src',/autoplay=false&muted=true/);
});

test('passing through Ao Vivo on a menu jump does not move the clips heading offscreen',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'no-preference'});
  const requested=[];
  await page.route('https://player.kick.com/**',r=>{requested.push(r.request().url());return r.abort()});
  await page.goto('/');
  await page.locator('#creator-menu').press('Enter');
  await page.locator('#creator-nav').getByRole('link',{name:'Conteúdo',exact:true}).press('Enter');
  await expect(page).toHaveURL(/#conteudo$/);
  await expect(page.locator('#conteudo h2')).toBeFocused();
  await expect(page.locator('#conteudo h2')).toBeInViewport();
  await expect(page.locator('#aovivo iframe')).toHaveCount(0);
  expect(requested).toHaveLength(0);
  const destination=page.url();
  await page.goBack();
  await expect(page).not.toHaveURL(destination);
  await page.goForward();
  await expect(page).toHaveURL(destination);
  await expect(page.locator('#conteudo h2')).toBeInViewport();
});

test('a broken agenda does not disable the independent KICK player', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await still(page);
  await page.route('**/creator.json', route => route.fulfill({status:503,body:'Unavailable'}));
  await page.route('https://player.kick.com/**', route =>
    route.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'}));
  await page.goto('/');
  await expect(page.locator('#live-status')).toHaveText('Agenda indisponível');
  await expect(page.locator('#aovivo iframe')).toHaveCount(0);
  await page.locator('#aovivo').evaluate(el => el.scrollIntoView({block:'start',behavior:'instant'}));
  const frame = page.locator('#aovivo iframe');
  await expect(frame).toHaveAttribute('src','https://player.kick.com/souoth?autoplay=false&muted=true');
  await frame.scrollIntoViewIfNeeded();
  await expect(frame.contentFrame().getByText('Player de teste')).toBeVisible();
  await expect(page.locator('#live-status')).toHaveText('Agenda indisponível');
});

test('um erro ao carregar o player não tira o canal oficial nem exige recarregar',async({page})=>{
  await page.setViewportSize({width:320,height:660});
  await still(page);
  let moduleRequests=0, documents=0;
  page.on('framenavigated',frame=>{if(frame===page.mainFrame())documents++});
  await page.route('**/kick-player.js*',route=>++moduleRequests<=2?route.fulfill({status:503}):route.continue());
  await page.route('https://player.kick.com/**',route=>route.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'}));
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo');
  const retry=live.getByRole('button',{name:'Tentar carregar o player novamente'});
  await expect(retry).toBeVisible();
  const box=await retry.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  await expect(live.getByRole('link',{name:/^Assistir na KICK/})).toHaveAttribute('href','https://kick.com/souoth');
  await expect(live.locator('iframe')).toHaveCount(0);
  expect(moduleRequests).toBe(1);
  await retry.press('Enter');
  await expect.poll(()=>moduleRequests).toBe(2);
  await expect(retry).not.toHaveAttribute('aria-disabled','true');
  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(live.locator('iframe')).toHaveAttribute('src',/autoplay=false&muted=true/);
  await expect(live.getByRole('heading',{name:'Assista aqui'})).toBeFocused();
  await expect(retry).toHaveCount(0);
  expect(moduleRequests).toBe(3);
  expect(documents).toBe(1);
});

for(const [width,connection] of [[390,{saveData:true}],[320,{effectiveType:'slow-2g'}],[1280,{effectiveType:'2g'}]])
test('economia de dados deixa a KICK disponível sem iniciar o player antes do pedido em '+width,async({page})=>{
  await page.setViewportSize({width,height:700});
  await page.addInitScript(network=>{
    localStorage.setItem('gt-motion-pref','off');
    Object.defineProperty(navigator,'connection',{value:network});
  },connection);
  let modules=0, frames=0;
  await page.route('**/kick-player.js*',route=>{modules++;return route.continue()});
  await page.route('https://player.kick.com/**',route=>{
    frames++;
    return route.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'});
  });
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo');
  const trigger=live.getByRole('button',{name:'Carregar player da KICK',exact:true});
  await expect(trigger).toBeVisible();
  await expect(live.getByRole('link',{name:/^Assistir na KICK/})).toHaveAttribute('href','https://kick.com/souoth');
  await expect(live.locator('iframe')).toHaveCount(0);
  expect(modules).toBe(0);
  expect(frames).toBe(0);
  await trigger.press('Enter');
  await expect(live.getByRole('heading',{name:'Assista aqui'})).toBeFocused();
  const frame=live.locator('iframe');
  await expect(frame).toHaveAttribute('src',/autoplay=false&muted=true/);
  await frame.scrollIntoViewIfNeeded();
  await expect(frame.contentFrame().getByText('Player de teste')).toBeVisible();
  expect(modules).toBe(1);
  expect(frames).toBe(1);
});

test('sem observador de visibilidade, a KICK pode ser carregada manualmente',async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await still(page);
  await page.addInitScript(()=>{delete window.IntersectionObserver});
  const requests=[];
  await page.route('https://player.kick.com/**',route=>{
    requests.push(route.request().url());
    return route.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'});
  });
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo');
  await expect(live.getByRole('link',{name:/^Assistir na KICK/})).toHaveAttribute('href','https://kick.com/souoth');
  const trigger=live.getByRole('button',{name:'Carregar player da KICK',exact:true});
  await expect(trigger).toBeVisible({timeout:3000});
  expect(requests).toHaveLength(0);
  await expect(live.locator('iframe')).toHaveCount(0);
  await trigger.press('Enter');
  await expect(live.getByRole('heading',{name:'Assista aqui'})).toBeFocused();
  const frame=live.locator('iframe');
  await expect(frame).toHaveAttribute('src',/autoplay=false&muted=true/);
  await frame.scrollIntoViewIfNeeded();
  await expect(frame.contentFrame().getByText('Player de teste')).toBeVisible();
  expect(requests).toHaveLength(1);
});

test('um módulo da KICK que não responde oferece nova tentativa sem remontar após resposta tardia',async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await still(page);
  await page.clock.install();
  let originalRequest, attempts=0, release, markReleased, releaseRetry;
  const heldRetry=new Promise(resolve=>releaseRetry=resolve);
  const stuck=new Promise(resolve=>release=resolve);
  const released=new Promise(resolve=>markReleased=resolve);
  await page.route('**/kick-player.js?*',async route=>{
    if(++attempts!==1){await heldRetry;return route.continue()}
    originalRequest=route.request();
    await stuck;
    try{await route.continue()}finally{markReleased()}
  });
  await page.route('https://player.kick.com/**',route=>route.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'}));
  try{
    // O primeiro import fica retido pelo teste. Aguarde load só depois de soltá-lo.
    await page.goto('/#aovivo',{waitUntil:'domcontentloaded'});
    await expect.poll(()=>attempts).toBe(1);
    await page.clock.fastForward(8100);
    const live=page.locator('#aovivo');
    const retry=live.getByRole('button',{name:'Tentar carregar o player novamente'});
    await expect(retry).toBeVisible({timeout:1500});
    const playerStatus=live.getByRole('status',{name:'Player da KICK',exact:true});
    await expect(live.getByRole('status',{name:'Agenda de lives',exact:true})).toHaveText('Agenda a definir');
    await expect(playerStatus).toHaveText('O player da KICK não carregou. Você pode tentar novamente.');
    await expect(live.getByRole('link',{name:/^Assistir na KICK/})).toHaveAttribute('href','https://kick.com/souoth');
    await expect(live.locator('iframe')).toHaveCount(0);
    await retry.press('Enter');
    await expect(playerStatus).toHaveText('Carregando o player da KICK.');
    await expect(retry).toBeFocused();
    releaseRetry();
    await expect(live.getByRole('heading',{name:'Assista aqui'})).toBeFocused();
    await expect(live.locator('iframe')).toHaveCount(1);
    const lateResponse=page.waitForResponse(response=>response.request()===originalRequest);
    release();
    await released;
    await live.locator('iframe').scrollIntoViewIfNeeded();
    await lateResponse;
    await page.waitForLoadState('load');
    await expect(live.locator('iframe').contentFrame().getByText('Player de teste')).toBeVisible();
    await expect(live.locator('iframe')).toHaveCount(1);
    await expect(playerStatus).toBeEmpty();
    expect(attempts).toBe(2);
  }finally{release();releaseRetry()}
});

for(const width of [320,390,1280])test('KICK: recuperar transmissão interrompida sem sair da seção a '+width,async({page})=>{
  await still(page);
  await page.setViewportSize({width,height:700});
  let requests=0;
  await page.route('https://player.kick.com/**',route=>++requests===1?route.abort():route.fulfill({contentType:'text/html',body:'<p>Player recuperado</p>'}));
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo'),frame=live.locator('iframe');
  // A navegação por teclado solta a âncora inicial antes de chegar ao iframe lazy.
  await expect(page.locator('html')).toHaveClass(/\bquarto\b/);
  await page.keyboard.press('ArrowDown');
  await frame.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await expect(frame).toBeInViewport({ratio:0.99});
  await expect.poll(()=>requests).toBe(1);
  const retry=live.getByRole('button',{name:'Recarregar player da KICK'});
  await expect(retry).toBeVisible({timeout:2000});
  await retry.press('Enter');
  await expect(frame.contentFrame().getByText('Player recuperado')).toBeVisible();
  await expect(retry).toBeFocused();
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute('src','https://player.kick.com/souoth?autoplay=false&muted=true');
  await expect(page.locator('#live-status')).toHaveText('Agenda a definir');
  await expect(page).toHaveURL(/#aovivo$/);
  expect(requests).toBe(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  expect((await retry.boundingBox()).height).toBeGreaterThanOrEqual(44);
});

for(const width of [320,390,1280])test('KICK: desligar interrompe o player até reabrir em '+width,async({page})=>{
  await still(page);
  await page.setViewportSize({width,height:740});
  let requests=0;
  await page.route('https://player.kick.com/**',route=>route.fulfill({
    contentType:'text/html',body:'<p>Player '+(++requests)+'</p>'
  }));
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo'),frame=live.locator('iframe');
  await frame.scrollIntoViewIfNeeded();
  await expect(frame.contentFrame().getByText('Player 1')).toBeVisible();
  const stop=live.getByRole('button',{name:'Desligar player da KICK'});
  const resume=live.getByRole('button',{name:'Reabrir player da KICK'});
  const retry=live.getByRole('button',{name:'Recarregar player da KICK'});
  await expect(stop).toBeVisible({timeout:1800});
  expect((await stop.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await stop.press('Enter');
  await expect(resume).toBeFocused();
  await expect(resume).toHaveAttribute('aria-expanded','false');
  await expect(retry).toBeHidden();
  await expect(frame).toHaveCount(0);
  await expect(live.getByRole('link',{name:'Abrir o canal na KICK'})).toHaveAttribute('href','https://kick.com/souoth');
  await page.locator('#conteudo').scrollIntoViewIfNeeded();
  await resume.scrollIntoViewIfNeeded();
  // Observe a janela de 460 ms em que a rolagem poderia remontar o player.
  await page.waitForTimeout(700);
  await expect(frame).toHaveCount(0);
  expect(requests).toBe(1);
  await resume.press('Space');
  await expect(stop).toBeFocused();
  await expect(stop).toHaveAttribute('aria-expanded','true');
  await expect(retry).toBeVisible();
  await expect(frame).toHaveCount(1);
  await frame.scrollIntoViewIfNeeded();
  await expect(frame.contentFrame().getByText('Player 2')).toBeVisible();
  await expect(frame).toHaveAttribute('src','https://player.kick.com/souoth?autoplay=false&muted=true');
  expect(requests).toBe(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);

  const landscape=width===320?[740,320]:width===390?[844,390]:[1280,540];
  const current=await frame.elementHandle();
  await page.setViewportSize({width:landscape[0],height:landscape[1]});
  await frame.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  const box=await frame.boundingBox();
  expect(box.width).toBeGreaterThan(landscape[1]*1.4);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(landscape[0]);
  expect(Math.abs(box.width*9/16-box.height)).toBeLessThan(2);
  expect(box.height).toBeLessThanOrEqual(landscape[1]);
  await expect(frame).toBeInViewport({ratio:0.99});
  expect(await current.evaluate(el=>el.isConnected)).toBe(true);
  await expect(frame.contentFrame().getByText('Player 2')).toBeVisible();
  expect(requests).toBe(2);
});

test('queda para 2G durante a carga automática deixa a decisão com o visitante',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('gt-motion-pref','off');
    Object.defineProperty(navigator,'connection',{value:{effectiveType:'4g'}});
  });
  await page.route('https://player.kick.com/**',r=>r.fulfill({body:'teste'}));
  await page.route('**/kick-player.js*',async route=>{
    await page.evaluate(()=>navigator.connection.effectiveType='2g');
    await route.continue();
  });
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo');
  const button=live.getByRole('button',{name:'Carregar player da KICK',exact:true});
  await expect(button).toBeVisible({timeout:3500});
  await expect(live.locator('iframe')).toHaveCount(0);
  await button.press('Enter');
  await expect(live.locator('iframe')).toHaveCount(1);
});

for(const [width,initial] of [[320,true],[390,false],[1280,false]]){
  test('KICK aguarda a aba visível antes de inserir o player em '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.addInitScript(hidden=>{
      localStorage.setItem('gt-motion-pref','off');
      Object.defineProperty(document,'hidden',{get:()=>hidden});
      window.setHidden=value=>{
        hidden=value;
        document.dispatchEvent(new Event('visibilitychange'));
      };
    },initial);
    await page.route('https://player.kick.com/**',r=>r.fulfill({body:'teste'}));
    let modules=0;
    await page.route('**/kick-player.js*',async route=>{
      if(!modules++&&!initial)await page.evaluate(()=>window.setHidden(true));
      await route.continue();
    });
    await page.goto('/#aovivo');
    const frame=page.locator('#aovivo iframe');
    await expect(page.locator('#kick-player-status')).toHaveCount(1);
    if(!initial)await expect.poll(()=>modules).toBe(1);
    // Ultrapassa a espera de 460 ms do player automático.
    await page.waitForTimeout(900);
    expect(modules).toBe(initial?0:1);
    await expect(frame).toHaveCount(0);
    await page.evaluate(()=>window.setHidden(false));
    await expect(frame).toHaveCount(1);
    await frame.evaluate(el=>el.dataset.original='yes');
    await page.evaluate(()=>{window.setHidden(true);window.setHidden(false)});
    await expect(frame).toHaveAttribute('data-original','yes');
    expect(modules).toBe(1);
  });
}

for(const width of [320,390,1280])test('KICK retoma a carga automática após reconexão em '+width,async({page,context})=>{
  await page.setViewportSize({width,height:800});
  await still(page);
  await page.route('https://player.kick.com/**',r=>r.fulfill({body:'teste'}));
  await page.goto('/');
  if(width!==390){
    await page.evaluate(()=>scrollTo(0,40));
    await expect(page.locator("#kick-player-status")).toHaveCount(1);
  }
  const requests=[];
  page.on('request',r=>{if(r.url().includes('/kick-player.js'))requests.push(r.url())});
  await context.setOffline(true);
  await expect.poll(()=>page.evaluate(()=>navigator.onLine)).toBe(false);
  await page.locator('#aovivo').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  await expect(page.locator('#live-links a[href="https://kick.com/souoth"]')).toBeVisible();
  await page.waitForTimeout(1000);
  expect(requests).toHaveLength(0);
  await context.setOffline(false);
  const frame=page.locator('#aovivo iframe');
  await expect(frame).toHaveCount(1);
  await frame.evaluate(el=>el.dataset.original='yes');
  await context.setOffline(true);
  await context.setOffline(false);
  await expect(frame).toHaveAttribute('data-original','yes');
  expect(requests).toHaveLength(1);
});

for(const width of [320,390,1280])test('KICK volta após perder a conexão no meio da importação em '+width,async({page,context})=>{
  await page.setViewportSize({width,height:800});
  await still(page);
  await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{effectiveType:'4g'}}));
  await page.route('https://player.kick.com/**',r=>r.fulfill({body:'teste'}));
  const modules=[];
  await page.route('**/kick-player.js*',async r=>{
    modules.push(r.request().url());
    if(modules.length>1)return r.continue();
    await context.setOffline(true);
    await expect.poll(()=>page.evaluate(()=>navigator.onLine)).toBe(false);
    await r.abort('internetdisconnected');
  });
  await page.goto('/#aovivo');
  await expect.poll(()=>modules.length).toBe(1);
  const live=page.locator('#aovivo');
  await page.waitForTimeout(800);
  await expect(live.locator('iframe')).toHaveCount(0);
  expect(modules).toHaveLength(1);
  await context.setOffline(false);
  await expect(live.locator('iframe')).toHaveCount(1);
  expect(modules).toHaveLength(2);
  expect(modules[1]).not.toBe(modules[0]);
});

for(const width of [320,390,1280])test('KICK respeita desligamento na mesma aba após atualizar em '+width,async({page})=>{
  await still(page);
  await page.setViewportSize({width,height:740});
  let requests=0;
  await page.route('https://player.kick.com/**',r=>r.fulfill({contentType:'text/html',body:'Player '+(++requests)}));
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo'),frame=live.locator('iframe');
  await frame.scrollIntoViewIfNeeded();
  await expect.poll(()=>requests).toBe(1);
  await live.getByRole('button',{name:'Desligar player da KICK'}).press('Enter');
  await page.reload();
  const start=live.getByRole('button',{name:'Carregar player da KICK',exact:true});
  await expect(start).toBeVisible({timeout:2200});
  await expect(frame).toHaveCount(0);
  expect(requests).toBe(1);
  await expect(live.locator('a[href="https://kick.com/souoth"]').first()).toBeVisible();
  await start.press('Enter');
  await frame.scrollIntoViewIfNeeded();
  await expect.poll(()=>requests).toBe(2);
  await page.reload();
  await expect(frame).toHaveCount(1);
});

test('KICK funciona com armazenamento da sessão bloqueado',async({page})=>{
  await still(page);
  await page.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw new DOMException('','SecurityError')}}));
  await page.route('https://player.kick.com/**',r=>r.abort());
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo');
  await live.getByRole('button',{name:'Desligar player da KICK'}).press('Enter');
  await expect(live.locator('iframe')).toHaveCount(0);
  await live.getByRole('button',{name:'Reabrir player da KICK'}).press('Enter');
  await expect(live.locator('iframe')).toHaveCount(1);
});

for(const width of [320,390,1280])test('KICK recupera o módulo da seção após interrupção inicial em '+width,async({page})=>{
  await still(page);
  await page.setViewportSize({width,height:800});
  let attempts=0;
  await page.route('https://player.kick.com/**',r=>r.fulfill({body:'teste'}));
  await page.route('**/creator-cut.js?*',r=>++attempts===1?r.abort():r.continue());
  await page.goto('/#aovivo');
  await expect.poll(()=>attempts).toBe(1);
  await page.locator('#aovivo').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  await page.evaluate(()=>{for(let i=0;i<3;i++)window.dispatchEvent(new Event('online'))});
  await expect(page.locator('#aovivo iframe')).toHaveCount(1,{timeout:3000});
  await expect(page.locator('#kick-player-status')).toHaveCount(1);
  expect(attempts).toBe(2);
});

test('KICK não perde a reconexão anterior ao erro do módulo da seção',async({page})=>{
  await still(page);
  let attempts=0,release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('https://player.kick.com/**',r=>r.fulfill({body:'teste'}));
  await page.route('**/creator-cut.js?*',async r=>{
    if(++attempts!==1)return r.continue();
    await gate;
    await r.abort();
  });
  try{
    await page.goto('/#aovivo',{waitUntil:'domcontentloaded'});
    await expect.poll(()=>attempts).toBe(1);
    await page.evaluate(()=>{
      window.dispatchEvent(new Event('offline'));
      window.dispatchEvent(new Event('online'));
    });
  }finally{release()}
  await expect(page.locator('#kick-player-status')).toHaveCount(1,{timeout:3000});
  await page.locator('#aovivo').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  await expect(page.locator('#aovivo iframe')).toHaveCount(1);
  expect(attempts).toBe(2);
});

for(const width of [320,390,1280])test('KICK retoma o player quando a rede volta antes da falha em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await still(page);
  await page.route('https://player.kick.com/**',r=>r.fulfill({body:'teste'}));
  let attempts=0;
  await page.route('**/kick-player.js*',async r=>{
    if(++attempts!==1)return r.continue();
    await page.evaluate(()=>{
      window.dispatchEvent(new Event('offline'));
      window.dispatchEvent(new Event('online'));
      window.dispatchEvent(new Event('online'));
    });
    await r.abort('internetdisconnected');
  });
  await page.goto('/#aovivo');
  await expect(page.locator('#aovivo iframe')).toHaveCount(1,{timeout:4000});
  expect(attempts).toBe(2);
  await expect(page.locator('#kick-player-status')).toHaveCount(1);
});

for(const width of [320,390,1280])test('Espaço desliga a KICK mesmo com foco tardio da seção em '+width,async({page})=>{
  await still(page);
  await page.setViewportSize({width,height:740});
  await page.route('https://player.kick.com/**',r=>r.fulfill({contentType:'text/html',body:'Player'}));
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo'),button=live.getByRole('button',{name:'Desligar player da KICK'});
  await button.focus();
  await page.keyboard.down('Space');
  await live.evaluate(section=>section.focus({preventScroll:true}));
  await page.keyboard.up('Space');
  await expect(live.locator('iframe')).toHaveCount(0,{timeout:1200});
  const reopen=live.getByRole('button',{name:'Reabrir player da KICK'});
  await expect(reopen).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(reopen).not.toBeFocused();
  expect(await page.evaluate(()=>sessionStorage.getItem('gt-kick-off'))).toBe('1');
});

test('sair do controle com Tab cancela Espaço sem desligar a KICK',async({page})=>{
  await still(page);
  await page.route('https://player.kick.com/**',r=>r.fulfill({contentType:'text/html',body:'Player'}));
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo'),button=live.getByRole('button',{name:'Desligar player da KICK'});
  await button.focus();
  await page.keyboard.down('Space');
  await live.evaluate(section=>section.focus({preventScroll:true}));
  await page.keyboard.press('Tab');
  await page.keyboard.up('Space');
  await expect(button).not.toBeFocused();
  await expect(live.locator('iframe')).toHaveCount(1);
});

for(const width of [320,390,1280])test('pedido da KICK não puxa de volta quem foi ler o topo em '+width,async({page})=>{
  await still(page);
  await page.setViewportSize({width,height:470});
  await page.addInitScript(()=>sessionStorage.setItem('gt-kick-off','1'));
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/kick-player.js*',async r=>{await gate;await r.continue()});
  await page.route('https://player.kick.com/**',r=>r.fulfill({contentType:'text/html',body:'Player'}));
  await page.goto('/#aovivo');
  const deck=page.locator('#aovivo .live-stage');
  const start=deck.getByRole('button',{name:'Carregar player da KICK'});
  await start.scrollIntoViewIfNeeded();
  await start.press('Enter');
  await expect(start).toHaveAttribute('aria-disabled','true');
  await deck.evaluate(el=>scrollBy({top:el.getBoundingClientRect().top-innerHeight+150,behavior:'instant'}));
  await expect(start).not.toBeInViewport();
  const before=await page.evaluate(()=>scrollY);
  release();
  await expect(page.locator('#aovivo iframe')).toHaveCount(1);
  expect(Math.abs(await page.evaluate(()=>scrollY)-before)).toBeLessThanOrEqual(2);
});
