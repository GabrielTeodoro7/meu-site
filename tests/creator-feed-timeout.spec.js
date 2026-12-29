const {test,expect}=require('@playwright/test');

const articles=[{title:'Resenha de teste',category:'resenha'}];
const catalog={channels:{},videos:[{title:'Clipe de teste',category:'games',url:'https://www.tiktok.com/@example/video/1234'}]};
for(const [filename,button,kept,recovered,payload] of [
  ['creator.json','Tentar carregar vídeos novamente','Resenha de teste','Clipe de teste',catalog],
  ['posts.json','Tentar carregar publicações novamente','Clipe de teste','Resenha de teste',articles]
]){
  test('Creator releases stalled initial and repeat requests for '+filename,async({page})=>{
    await page.setViewportSize({width:320,height:640});
    await page.clock.install();
    const fail='**/'+filename,other=filename==='posts.json'?'**/creator.json':'**/posts.json';
    await page.route(other,r=>r.fulfill({json:filename==='posts.json'?catalog:articles}));
    let calls=0,release;
    const blocked=new Promise(resolve=>release=resolve);
    await page.route(fail,async route=>{
      if(++calls>=3)return route.fulfill({json:payload});
      await blocked;
      return route.abort().catch(()=>{});
    });
    const section=page.locator('#conteudo'),search=section.getByRole('searchbox');
    const retry=section.getByRole('button',{name:button,exact:true});
    try{
      await page.goto('/#conteudo');
      await expect(section.getByRole('heading',{name:kept})).toBeVisible();
      await expect.poll(()=>calls).toBe(1);
      await search.fill('TESTE');
      await expect(retry).toHaveCount(0);
      await page.clock.fastForward(11000);
      await expect(retry).toBeVisible();
      await retry.press('Enter');
      await expect.poll(()=>calls).toBe(2);
      await expect(filename==='creator.json'?section.getByRole('button',{name:'Carregando vídeos…',exact:true}):retry).toHaveAttribute('aria-disabled','true');
      await page.clock.fastForward(11000);
      await expect(retry).not.toHaveAttribute('aria-disabled','true');
      await expect(retry).toBeFocused();
      await retry.press('Enter');
      await expect(section.getByRole('heading',{name:recovered})).toBeVisible();
      await expect(section.getByRole('heading',{name:kept})).toBeVisible();
      await expect(search).toHaveValue('TESTE');
      await expect(search).toBeFocused();
      await expect(retry).toHaveCount(0);
      expect(calls).toBe(3);
    }finally{release()}
  });
}

test('chegar conteúdo em segundo plano não devolve a rolagem ao cartão focado',async({page})=>{
  await page.setViewportSize({width:390,height:700});
  await page.route('https://**/*',route=>route.abort());
  await page.route('**/creator.json',route=>route.fulfill({json:catalog}));
  let release;
  const slow=new Promise(resolve=>{release=resolve});
  await page.route('**/posts.json',async route=>{
    await slow;
    await route.fulfill({json:articles});
  });
  try{
    await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
    await page.goto('/');
    await page.locator('h1').press('Shift');
    await expect(page.locator('html')).toHaveClass(/\bquarto\b/);
    await page.evaluate(()=>document.fonts.ready);
    // Isola o scroll provocado pelo foco da ancoragem de layout do navegador.
    await page.addStyleTag({content:'html,body{overflow-anchor:none!important;scroll-behavior:auto!important}'});
    const feed=page.locator('#creator-feed');
    const card=feed.getByRole('button',{name:'Salvar: Clipe de teste'});
    await card.focus();
    await expect(card).toBeFocused();
    const position=await page.evaluate(()=>{
      window.scrollTo({top:0,behavior:'instant'});
      return window.scrollY;
    });
    expect(position).toBe(0);
    await expect(card).not.toBeInViewport();
    release();
    await expect(feed.getByRole('heading',{name:'Resenha de teste'})).toBeVisible();
    await expect(card).toBeFocused();
    expect(Math.abs(await page.evaluate(()=>window.scrollY)-position)).toBeLessThanOrEqual(2);
  }finally{release()}
});
