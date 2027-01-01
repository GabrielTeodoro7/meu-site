const {test,expect}=require('@playwright/test');
test.use({hasTouch:true});
for(const width of [320,390])test('toque com economia de dados traz o player para a tela em '+width,async({page})=>{
  await page.setViewportSize({width,height:640});
  await page.addInitScript(()=>{
    localStorage.setItem('gt-motion-pref','off');
    Object.defineProperty(navigator,'connection',{value:{saveData:true}});
  });
  await page.route('https://player.kick.com/**',r=>r.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'}));
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo');
  await live.getByRole('button',{name:'Carregar player da KICK',exact:true}).tap();
  await expect(live.locator('iframe')).toBeInViewport({ratio:.9,timeout:2000});
  await expect(live.locator('iframe').contentFrame().getByText('Player de teste')).toBeVisible();
});

test('carregamento manual tardio não rouba o foco de quem voltou aos canais',async({page})=>{
  await page.setViewportSize({width:390,height:740});
  await page.addInitScript(()=>{
    localStorage.setItem('gt-motion-pref','off');
    Object.defineProperty(navigator,'connection',{value:{saveData:true}});
  });
  let release;
  const gate=new Promise(resolve=>release=resolve);
  await page.route('**/kick-player.js?*',async r=>{await gate;await r.continue()});
  await page.route('https://player.kick.com/**',r=>r.abort());
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo'),channel=live.getByRole('link',{name:/Assistir na KICK/});
  try{
    await live.getByRole('button',{name:'Carregar player da KICK',exact:true}).tap();
    await channel.focus();
  }finally{release()}
  await expect(live.locator('iframe')).toHaveCount(1);
  await expect(channel).toBeFocused();
  await expect(channel).toBeInViewport();
});

for(const [width,height] of [[640,320],[740,320],[844,320],[844,390]])test('KICK em paisagem: vídeo dentro da tela ao carregar e reabrir em '+width+'x'+height,async({page})=>{
  await page.setViewportSize({width,height});
  await page.addInitScript(()=>{
    localStorage.setItem('gt-motion-pref','off');
    Object.defineProperty(navigator,'connection',{value:{saveData:true}});
  });
  await page.route('https://player.kick.com/**',r=>r.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'}));
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo'),frame=live.locator('iframe');
  for(const label of ['Carregar','Reabrir']){
    await live.getByRole('button',{name:label+' player da KICK',exact:true}).tap();
    await expect(frame.contentFrame().getByText('Player de teste')).toBeVisible();
    const header=await page.locator('.creator-header').boundingBox();
    const box=await frame.boundingBox();
    await expect(frame).toBeInViewport({ratio:.98,timeout:1200});
    expect(box.y).toBeGreaterThanOrEqual(header.y+header.height-1);
    if(label==='Carregar')await live.getByRole('button',{name:'Desligar player da KICK'}).tap();
  }
});

for(const leave of [false,true])test('girar a tela depois de carregar a KICK '+(leave?'respeita saída para outra seção':'mantém a imagem sem reiniciar'),async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{
    localStorage.setItem('gt-motion-pref','off');
    Object.defineProperty(navigator,'connection',{value:{saveData:true}});
  });
  let loads=0;
  await page.route('https://player.kick.com/**',r=>{
    loads++;
    return r.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'});
  });
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo'),frame=live.locator('iframe');
  await live.getByRole('button',{name:'Carregar player da KICK',exact:true}).tap();
  await expect(frame.contentFrame().getByText('Player de teste')).toBeVisible();
  await expect(frame).toBeInViewport({ratio:.95});
  if(leave){
    await page.locator('#inicio').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
    await expect(frame).not.toBeInViewport();
  }
  await page.setViewportSize({width:844,height:390});
  await page.waitForTimeout(400);
  if(leave)await expect(frame).not.toBeInViewport();
  else{
    await expect(frame).toBeInViewport({ratio:.98,timeout:1500});
    await page.setViewportSize({width:390,height:844});
    await expect(frame).toBeInViewport({ratio:.95});
  }
  expect(loads).toBe(1);
});

for(const [width,height] of [[640,320],[844,390]])test('recarregar por toque traz o player inteiro de volta em '+width,async({page})=>{
  await page.setViewportSize({width,height});
  await page.addInitScript(()=>{
    localStorage.setItem('gt-motion-pref','off');
    Object.defineProperty(navigator,'connection',{value:{saveData:true}});
  });
  let requests=0;
  await page.route('https://player.kick.com/**',r=>r.fulfill({contentType:'text/html',body:'<p>Tentativa '+(++requests)+'</p>'}));
  await page.goto('/#aovivo');
  const live=page.locator('#aovivo'),frame=live.locator('iframe');
  await live.getByRole('button',{name:'Carregar player da KICK',exact:true}).tap();
  await expect(frame.contentFrame().getByText('Tentativa 1')).toBeVisible();
  const reload=live.getByRole('button',{name:'Recarregar player da KICK'});
  await reload.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await reload.tap();
  await expect(frame.contentFrame().getByText('Tentativa 2')).toBeVisible();
  await expect(frame).toBeInViewport({ratio:.98,timeout:1500});
  expect(requests).toBe(2);
  await expect(frame).toHaveCount(1);
});
