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
