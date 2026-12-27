const {test,expect}=require('@playwright/test');

test.describe('Navegação essencial do portfólio sem JavaScript',()=>{
  test.use({javaScriptEnabled:false});
  for(const width of [320,390,1366]){
    test('Projetos e contato continuam no cabeçalho a '+width,async({page})=>{
      await page.setViewportSize({width,height:760});
      await page.goto('/pro.html');
      const nav=page.getByRole('navigation',{name:'Atalhos do portfólio'});
      const projects=nav.getByRole('link',{name:'Projetos'});
      const contact=nav.getByRole('link',{name:'Contato'});
      for(const link of [projects,contact]){
        await expect(link).toBeInViewport({ratio:1});
        expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
      }
      await projects.press('Enter');
      await expect(page).toHaveURL(/#panel-projetos$/);
      await expect(page.locator('#panel-projetos h2').first()).toBeInViewport();
      await contact.click();
      await expect(page).toHaveURL(/#contato$/);
      await expect(page.locator('#contato h2')).toBeInViewport();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
  test('link compartilhado dos projetos abre no título mesmo sem scripts',async({page})=>{
    await page.setViewportSize({width:320,height:640});
    await page.goto('/pro.html#projetos');
    const title=page.getByRole('heading',{name:'Projetos',exact:true});
    await expect(title).toBeInViewport({ratio:1,timeout:1800});
    const bar=await page.getByRole('navigation',{name:'Atalhos do portfólio'}).boundingBox();
    const heading=await title.boundingBox();
    expect(heading.y).toBeGreaterThan(bar.y+bar.height);
    await expect(page.locator('#panel-projetos #repo-search')).toBeHidden();
  });
});

test('o cabeçalho funciona quando app.js não carrega e não duplica atalhos quando volta',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/app.js?*',r=>r.abort());
  await page.goto('/pro.html');
  const nav=page.getByRole('navigation',{name:'Atalhos do portfólio'});
  await expect(nav.getByRole('link',{name:'Contato'})).toBeVisible();
  await expect(page.locator('#menu-toggle')).toBeHidden();
  await nav.getByRole('link',{name:'Contato'}).click();
  await expect(page.locator('#contato h2')).toBeInViewport();
  await page.unroute('**/app.js?*');
  await page.goto('/pro.html');
  await expect(page.locator('.pro-basic-nav')).toBeHidden();
  await page.getByRole('button',{name:'Menu',exact:true}).click();
  await expect(page.getByRole('navigation',{name:'Seções do site'}).getByRole('link',{name:'Contato'})).toBeVisible();
});

for(const width of [320,390])test('Navegação rápida permite nova tentativa a '+width+' px',async({page})=>{
  await page.setViewportSize({width,height:844});
  let attempts=0, release;
  const first=new Promise(resolve=>release=resolve);
  await page.route('**/hub.js?*',async route=>{
    if(++attempts!==1)return route.continue();
    await first;
    return route.fulfill({status:503});
  });
  const button=page.getByRole('button',{name:/Navegação rápida/});
  const dialog=page.getByRole('dialog',{name:'Navegação rápida'});
  try{
    await page.goto('/pro.html');
    await page.addStyleTag({content:'html { font-size: 150% }'});
    // Separe a tentativa explícita da recuperação automática ao chegar ao rodapé.
    await button.evaluate(el=>el.focus({preventScroll:true}));
    await page.keyboard.press('Enter');
    await expect.poll(()=>attempts).toBe(1);
    release();
    const status=page.locator('#pro-hub-status');
    await expect(status).toContainText('Tente novamente.',{timeout:2000});
    const fits=await status.evaluate(el=>{
      const footer=el.closest('footer');
      const range=document.createRange();
      range.selectNodeContents(el);
      const text=range.getBoundingClientRect(),box=footer.getBoundingClientRect();
      return text.left>=box.left && text.right<=box.right;
    });
    expect(fits).toBe(true);
    await expect(button).toBeFocused();
    await button.press('Enter');
    await expect(dialog.getByRole('searchbox')).toBeFocused();
    await expect(page.locator('#pro-hub-status')).toBeHidden();
    expect(attempts).toBe(2);
  }finally{release();}
});

test('uma recuperação em segundo plano limpa o aviso da navegação rápida',async({page})=>{
  await page.setViewportSize({width:320,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  let attempts=0;
  await page.route('**/hub.js?*',route=>++attempts===1?route.fulfill({status:503}):route.continue());
  await page.goto('/pro.html');
  const button=page.getByRole('button',{name:/Navegação rápida/});
  const status=page.locator('#pro-hub-status');
  // Aciona pelo teclado sem rolar até o rodapé, para separar as duas tentativas.
  await button.evaluate(el=>el.focus({preventScroll:true}));
  await page.keyboard.press('Enter');
  await expect(status).toContainText('Tente novamente.');
  expect(attempts).toBe(1);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect.poll(()=>button.evaluate(el=>typeof el.onclick==='function')).toBe(true);
  await expect(status).toBeHidden();
  expect(attempts).toBe(2);
  await expect(page.getByRole('dialog',{name:'Navegação rápida'})).toBeHidden();
});

test('busca de projetos recupera o filtro sem perder o texto digitado',async({page})=>{
  await page.setViewportSize({width:320,height:844});
  let attempts=0;
  await page.route('**/search.js?*',route=>++attempts<=2?route.fulfill({status:503}):route.continue());
  await page.route('https://api.github.com/**',route=>route.fulfill({json:[]}));
  await page.goto('/pro.html#projetos');
  await expect.poll(()=>attempts).toBe(1);
  await expect(page.locator('script[src^="search.js"]')).toHaveCount(0);
  const finder=page.locator('#panel-projetos .finder');
  const field=finder.getByRole('searchbox');
  await field.fill('LaunchControl');
  await expect(finder.getByRole('status')).toContainText('A busca não carregou.');
  await expect(field).toBeFocused();
  const retry=finder.getByRole('button',{name:'Tentar busca novamente'});
  await retry.press('Enter');
  await expect(retry).toBeHidden();
  await expect(field).toHaveValue('LaunchControl');
  await expect(field).toBeFocused();
  await expect(finder.getByRole('status')).toHaveText('1 projeto encontrado');
  await expect(page.getByRole('heading',{name:'PedeON by GATEON'})).toBeHidden();
  expect(attempts).toBe(3);
});

test('busca da Resenha pode ser usada ao entrar direto no capítulo',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  let ready=false;
  await page.route('**/search.js?*',route=>ready?route.continue():route.fulfill({status:503}));
  await page.route('**/posts.json',route=>route.fulfill({json:[{title:'Uma resenha de teste',text:'Conteúdo local de teste'}]}));
  await page.goto('/pro.html#resenha');
  const finder=page.locator('#panel-resenha .finder');
  const field=finder.getByRole('searchbox');
  await field.fill('teste');
  const status=finder.getByRole('status');
  await expect(status).toContainText('A busca não carregou.');
  ready=true;
  await finder.getByRole('button',{name:'Tentar busca novamente'}).click();
  await expect(status).toHaveText('1 publicação encontrada');
  await expect(field).toHaveValue('teste');
  await expect(field).toBeFocused();
});

for(const width of [320,390]){
  test('Modo Pro mantém rodapé e demonstrações dentro da tela com texto a 200% ('+width+')',async({page})=>{
    await page.setViewportSize({width,height:760});
    await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
    await page.goto('/pro.html#projetos');
    await page.evaluate(()=>document.documentElement.style.setProperty('font-size','200%','important'));
    await page.evaluate(()=>document.fonts.ready);
    const sizes=await page.evaluate(()=>{
      const r=e=>e.getBoundingClientRect();
      return {
        viewport:innerWidth,
        document:document.documentElement.scrollWidth,
        controls:[...document.querySelectorAll('.boneco span, .study .simulate,footer>a,#command-open,#gt-customize')].map(e=>[e.textContent.trim().split(/\s+/).slice(0,3).join(' '),Math.round(r(e).right),Math.round(r(e).left)])
      };
    });
    expect(sizes.viewport).toBe(width);
    expect(sizes.controls.filter(([,right,left])=>right>width+1||left< -1)).toEqual([]);
    expect(sizes.document).toBe(width);
    await page.getByRole('button',{name:'Enviar à cozinha'}).press('Enter');
    await expect(page.locator('.pede')).toContainText('A cozinha recebe a comanda com os itens e o total.');
  });
}
