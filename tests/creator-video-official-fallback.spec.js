const {test,expect}=require('@playwright/test');

test('Catálogo indisponível mantém os canais oficiais ao alcance',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
  const outside=[];
  await page.route('https://**/*',r=>{outside.push(new URL(r.request().url()).hostname);return r.abort();});
  await page.route('**/creator.json',r=>r.fulfill({status:503}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/');
  await page.getByRole('button',{name:'Vídeos',exact:true}).press('Enter');
  const feed=page.locator('#creator-feed');
  await expect(feed.getByRole('heading')).toHaveText('Nenhum vídeo disponível no momento.');
  for(const [label,href] of [
    ['Ver canal TH no YouTube','https://www.youtube.com/@ugabrielteodoro'],
    ['Abrir perfil no TikTok','https://www.tiktok.com/@ugabrielteodoro']
  ]){
    const link=feed.getByRole('link',{name:label});
    await expect(link).toHaveAttribute('href',href,{timeout:2500});
    await expect(link).toHaveAttribute('rel','noopener noreferrer');
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await link.focus();
    await expect(link).toBeFocused();
  }
  await expect(page.locator('#creator-results')).toContainText('catálogo completo');
  expect(outside.filter(host=>/youtube|tiktok/i.test(host))).toEqual([]);
});

test('Catálogo disponível continua respeitando seus canais configurados',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
  await page.route('https://player.kick.com/**',r=>r.abort());
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/');
  await page.getByRole('button',{name:'Vídeos',exact:true}).press('Enter');
  const feed=page.locator('#creator-feed');
  await expect(feed.getByRole('heading')).toHaveText('Ainda não há vídeos aqui.');
  await expect(feed.getByRole('link')).toHaveCount(0);
});

for(const [width,height] of [[568,320],[844,390],[320,640]]){
  test('vídeo cabe inteiro no diálogo sem rolagem lateral em '+width+'x'+height,async({page})=>{
    await page.setViewportSize({width,height});
    await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
    await page.route('https://**/*',r=>r.abort());
    const title='Corte'+'x'.repeat(65);
    await page.route('**/creator.json',r=>r.fulfill({json:{videos:[{title,url:'https://youtu.be/abc123DEF45'}]}}));
    await page.route('**/posts.json',r=>r.fulfill({json:[]}));
    await page.goto('/');
    const cover=page.getByRole('button',{name:'Assistir '+title});
    await cover.press('Enter');
    const dialog=page.getByRole('dialog',{name:title});
    const close=dialog.getByRole('button',{name:'Fechar'});
    await expect(close).toBeFocused();
    const frame=dialog.locator('iframe');
    await frame.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const box=await frame.boundingBox();
    expect(box.width).toBeGreaterThan(200);
    expect(Math.abs(box.width*9/16-box.height)).toBeLessThan(2);
    expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0);
    await expect(frame).toBeInViewport({ratio:0.99});
    if(width===320){
      const original=await frame.elementHandle();
      await page.setViewportSize({width:height,height:width});
      await frame.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await expect(frame).toBeInViewport({ratio:0.99});
      expect(await original.evaluate(el=>el.isConnected)).toBe(true);
      expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0);
    }
    await page.keyboard.press('Escape');
    await expect(cover).toBeFocused();
  });
}

for(const width of [320,390])test('cenário atrasado mantém o canal do catálogo visível em '+width,async({page})=>{
  await page.setViewportSize({width,height:470});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://**/*',r=>r.abort());
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/serra/quarto.css*',async r=>{await gate;await r.continue()});
  await page.route('**/creator.json',r=>r.fulfill({status:503}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  try{
    await page.goto('/#conteudo',{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:'Vídeos',exact:true}).press('Enter');
    const channel=page.locator('#creator-feed').getByRole('link',{name:'Abrir perfil no TikTok'});
    await channel.focus();
    await channel.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(channel).toBeInViewport({ratio:1});
    release();
    await expect(page.locator('html')).toHaveClass(/quarto/);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    await expect(channel).toBeFocused();
    await expect(channel).toBeInViewport({ratio:1,timeout:1200});
    expect(await channel.evaluate(el=>el.getBoundingClientRect().top>=document.querySelector('.creator-header').getBoundingClientRect().bottom)).toBe(true);
  }finally{release()}
});
