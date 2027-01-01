const { test, expect } = require('@playwright/test');

test('a real video entry only contacts YouTube after an explicit play action', async ({ page, baseURL }) => {
  const external = [];
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', async route => {
    const request = new URL(route.request().url());
    if (request.origin === new URL(baseURL).origin) {
      if (request.pathname.endsWith('/creator.json')) {
        return route.fulfill({ json: { videos: [{
          title: 'Clipe de teste', category: 'games', url: 'https://www.youtube.com/watch?v=abc123DEF45'
        }] } });
      }
      return route.continue();
    }
    external.push(request.href);
    if (request.hostname === 'www.youtube-nocookie.com') {
      return route.fulfill({ contentType: 'text/html', body: '<main>Player de teste</main>' });
    }
    return route.abort();
  });
  await page.goto('/#conteudo');
  const cover = page.getByRole('button', { name: 'Assistir Clipe de teste' });
  await expect(cover).toBeVisible();
  await cover.scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(external, 'no external thumbnail before play').toEqual([]);
  await expect(page.locator('iframe')).toHaveCount(0);

  await cover.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Clipe de teste' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription('Player externo carregado apenas quando você escolhe assistir.');
  await expect(dialog.frameLocator('iframe').getByText('Player de teste')).toBeVisible();
  expect(external).toEqual(['https://www.youtube-nocookie.com/embed/abc123DEF45?autoplay=1&rel=0']);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(cover).toBeFocused();
});


test('the external link remains reachable when the embedded player does not load',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://**/*',route=>route.abort());
  await page.route('**/creator.json',route=>route.fulfill({json:{videos:[
    {title:'Clipe de teste',category:'games',url:'https://youtu.be/abc123DEF45?t=10'}
  ]}}));
  await page.goto('/#conteudo');
  const cover=page.getByRole('button',{name:'Assistir Clipe de teste'});
  await cover.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Clipe de teste'});
  const external=dialog.getByRole('link',{name:'Abrir no YouTube'});
  await expect(external).toBeVisible();
  await expect(external).toHaveAttribute('href','https://www.youtube.com/watch?v=abc123DEF45&t=10s');
  await expect(dialog.locator('iframe')).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/abc123DEF45?autoplay=1&rel=0&start=10');
  await expect(external).toHaveAttribute('target','_blank');
  await expect(external).toHaveAttribute('rel',/noopener/);
  await expect.poll(async()=>Math.round((await external.boundingBox()).height)).toBeGreaterThanOrEqual(44);
  await expect(dialog.getByRole('button',{name:'Fechar'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(external).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(external).toHaveCount(0);
  await expect(cover).toBeFocused();
});

test('closing the player returns to its opener after the Resenha finishes loading',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/posts.json',async route=>{
    await gate;
    return route.fulfill({json:[{title:'Resenha atrasada',category:'resenha'}]});
  });
  await page.route('**/creator.json',route=>route.fulfill({json:{channels:{},videos:[
    {title:'Clipe de teste',url:'https://youtu.be/abcDEF12345',date:'2026-01-01',category:'games'}
  ]}}));
  await page.route('https://www.youtube-nocookie.com/**',route=>route.fulfill({body:'Player de teste'}));
  try{
    await page.goto('/#conteudo');
    const opener=page.locator('#creator-feed').getByRole('button',{name:'Assistir Clipe de teste'});
    await opener.press('Enter');
    const dialog=page.getByRole('dialog',{name:'Clipe de teste'});
    await expect(dialog.getByRole('button',{name:'Fechar'})).toBeFocused();
    release();
    await expect(page.locator('#creator-posts').getByRole('heading',{name:'Resenha atrasada'})).toHaveCount(1);
    await expect(dialog.getByRole('button',{name:'Fechar'})).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(page.locator('#creator-results')).toHaveText('2 resultados');
    await expect(opener).toBeFocused();
    await expect(page.locator('#watch-player iframe')).toHaveCount(0);
  }finally{release()}
});

for(const [value,seconds,width=1280] of [
  ['t=1m20s',80],['start=32',32],['t=0',0],['t=999999999999999999',0],['t=-2',0],
  ['#t=1m23s',83,390],['#t=217',217,320],['t=29#t=20',29],['#t=-3',0]
]){
  test('Creator normalizes clip start time: '+value,async({page})=>{
    await page.setViewportSize({width,height:820});
    await page.route('https://**/*',route=>route.abort());
    await page.route('**/creator.json',route=>route.fulfill({json:{videos:[
      {title:'Clipe de teste',category:'games',url:'https://www.youtube.com/watch?v=abc123DEF45&si=teste'+(value.startsWith('#')?'':'&')+value}
    ]}}));
    await page.goto('/#conteudo');
    // WebKit finishes native fragment focus on the next paint after load.
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    const card=page.locator('.creator-content-card').filter({has:page.getByRole('heading',{name:'Clipe de teste',exact:true})});
    await card.getByRole('button',{name:'Assistir',exact:true}).press('Enter');
    const dialog=page.getByRole('dialog',{name:'Clipe de teste'});
    await expect(dialog.getByRole('link',{name:'Abrir no YouTube'})).toHaveAttribute(
      'href','https://www.youtube.com/watch?v=abc123DEF45'+(seconds?'&t='+seconds+'s':''));
    await expect(dialog.locator('iframe')).toHaveAttribute(
      'src','https://www.youtube-nocookie.com/embed/abc123DEF45?autoplay=1&rel=0'+(seconds?'&start='+seconds:''));
  });
}

for(const [width,height] of [[640,320],[844,390],[960,540]])test('clipe em paisagem sem rolar para ver vídeo ou fechar '+width,async({page})=>{
  await page.setViewportSize({width,height});
  await page.route('https://**/*',r=>r.abort());
  await page.route('https://www.youtube-nocookie.com/**',r=>r.fulfill({contentType:'text/html',body:'<main>Player de teste</main>'}));
  await page.route('**/creator.json',r=>r.fulfill({json:{videos:[
    {title:'Clipe de teste com um título extenso que ocupa várias linhas',category:'games',url:'https://youtu.be/abc123DEF45'}
  ]}}));
  await page.goto('/#conteudo');
  const cover=page.getByRole('button',{name:/Assistir Clipe de teste/});
  await expect(cover).toBeVisible();
  await cover.scrollIntoViewIfNeeded();
  await cover.press('Enter');
  const dialog=page.locator('#creator-watch'),frame=dialog.locator('iframe');
  await expect(dialog.getByRole('button',{name:'Fechar'})).toBeFocused();
  await expect(dialog.getByRole("button",{name:"Fechar"})).toBeInViewport();
  await expect(frame).toBeInViewport({ratio:.99,timeout:1500});
  expect((await frame.boundingBox()).width).toBeGreaterThan(width*.5);
  expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('link',{name:'Abrir no YouTube'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(cover).toBeFocused();
});

for(const [w,h] of [[320,568],[360,740],[390,844]])test('girar o clipe com texto a 150% mantém o vídeo e o botão Fechar sem recarga '+w,async({page})=>{
  await page.setViewportSize({width:w,height:h});
  let loads=0;
  await page.route('https://**/*',r=>r.abort());
  await page.route('https://www.youtube-nocookie.com/**',r=>{
    loads++;
    return r.fulfill({contentType:'text/html',body:'<main>Player de teste</main>'});
  });
  await page.route('**/creator.json',r=>r.fulfill({json:{videos:[
    {title:'Clipe de teste com título comprido para conferir o espaço disponível quando o vídeo muda de posição',category:'games',url:'https://youtu.be/abc123DEF45'}
  ]}}));
  await page.goto('/#conteudo');
  const cover=page.getByRole('button',{name:/Assistir Clipe de teste/});
  await cover.click();
  const dialog=page.locator('#creator-watch'),frame=dialog.locator('iframe');
  await expect(frame.contentFrame().getByText('Player de teste')).toBeVisible();
  for(const [width,height] of [[w,h],[h,w],[w,h]]){
    await page.setViewportSize({width,height});
    await dialog.evaluate(dialog=>{
      for(const el of dialog.querySelectorAll("#watch-title,#watch-close,#watch-alternative a,#watch-note")){
        el.style.fontSize="";
        el.style.fontSize=1.5*parseFloat(getComputedStyle(el).fontSize)+"px";
      }
    });
    await expect(frame).toBeInViewport({ratio:.99,timeout:2000});
    await expect(dialog.getByRole('button',{name:'Fechar'})).toBeInViewport({ratio:.99});
  }
  expect(loads).toBe(1);
  await dialog.getByRole('button',{name:'Fechar'}).click();
  await expect(frame).toHaveCount(0);
});

test('um título longo aceita teclado e volta ao início ao trocar de clipe',async({page})=>{
  await page.setViewportSize({width:640,height:320});
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/creator.json',r=>r.fulfill({json:{videos:[
    {title:'Primeiro '+ 'trecho da resenha '.repeat(5),category:'games',url:'https://youtu.be/abc123DEF45'},
    {title:'Segundo '+ 'trecho da resenha '.repeat(5),category:'games',url:'https://youtu.be/abc123DEF46'}
  ]}}));
  await page.goto('/#conteudo');
  const title=page.locator('#watch-title');
  await page.getByRole('button',{name:/Assistir Primeiro/}).click();
  await expect(page.locator('#watch-close')).toBeFocused();
  await expect.poll(()=>title.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
  await page.keyboard.press('Shift+Tab');
  await expect(title).toBeFocused({timeout:1500});
  await page.keyboard.press('ArrowDown');
  await expect.poll(()=>title.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/Assistir Segundo/}).click();
  await expect(title).toHaveText(/^Segundo/);
  await expect(page.locator('#watch-close')).toBeFocused();
  expect(await title.evaluate(el=>el.scrollTop)).toBe(0);
  await page.setViewportSize({width:1440,height:1080});
  await expect(title).toHaveJSProperty("tabIndex",-1);
  await page.setViewportSize({width:640,height:320});
  await expect(title).toHaveJSProperty("tabIndex",0);
});
