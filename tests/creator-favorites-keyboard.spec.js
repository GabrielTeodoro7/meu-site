const {test,expect} = require('@playwright/test');

test('keyboard focus stays in the Creator feed when saving and removing favorites', async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/posts.json',route=>route.fulfill({json:[
    {title:'História um',category:'resenha',text:'Teste local'},
    {title:'História dois',category:'resenha',text:'Teste local'}
  ]}));
  await page.goto('/#conteudo');
  const all=page.locator('#creator-feed');
  const cards=all.locator('article');
  await expect(cards).toHaveCount(2);
  const first=cards.first().getByRole('button',{name:/Salvar/});
  await first.focus();
  await page.keyboard.press('Enter');
  const savedFirst=cards.first().locator('button[aria-pressed=true]');
  await expect(savedFirst).toBeFocused({timeout:1500});
  await expect(savedFirst).toHaveAccessibleName('Salvar: História um');
  await cards.nth(1).getByRole('button',{name:/Salvar/}).click();
  await page.reload();
  await expect(all.locator('button[aria-pressed=true]')).toHaveCount(2);

  const showSaved=page.locator('[data-filter=salvos]');
  await showSaved.click();
  await all.getByRole('button',{name:'Salvar: História um'}).focus();
  await page.keyboard.press('Space');
  await expect(cards).toHaveCount(1);
  await expect(all.getByRole('button',{name:'Salvar: História dois'})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(all.getByText('Sua lista está vazia.')).toBeVisible();
  await expect(showSaved).toBeFocused();
});


test('an empty favorites list takes readers back to content using the keyboard',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',route=>route.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',route=>route.fulfill({json:[{title:'Uma história',category:'resenha'}]}));
  await page.goto('/#conteudo');
  const feed=page.locator('#creator-feed'), all=page.locator('[data-filter=todos]');
  await page.locator('[data-filter=salvos]').press('Enter');
  await expect(feed.getByRole('heading',{name:'Sua lista está vazia.'})).toBeVisible();
  const browse=feed.getByRole('button',{name:'Ver todos os conteúdos'});
  await expect(browse).toBeVisible();
  expect((await browse.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await browse.press('Enter');
  await expect(all).toBeFocused();
  await expect(all).toHaveAttribute('aria-pressed','true');
  await expect(feed.getByRole('heading',{name:'Uma história'})).toBeVisible();
  expect(new URL(page.url()).hash).toBe('#conteudo');
});

test('Creator tabs share favorites without reloading or stealing focus',async({context,page,baseURL})=>{
  await context.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
  await context.route('**/posts.json',r=>r.fulfill({json:[{title:'História compartilhada',category:'resenha'},{title:'Mais uma história',category:'resenha'}]}));
  const second=await context.newPage();
  await second.setViewportSize({width:320,height:640});
  await page.goto('/#conteudo');
  await second.goto(new URL('/#conteudo',baseURL).href);
  const favorite=p=>p.locator('#creator-feed').getByRole('button',{name:'Salvar: História compartilhada'});
  await favorite(second).focus();
  await favorite(page).press('Enter');
  await expect(favorite(second)).toHaveAttribute('aria-pressed','true',{timeout:2000});
  await expect(favorite(second)).toBeFocused();
  const other=p=>p.locator('#creator-feed').getByRole('button',{name:'Salvar: Mais uma história'});
  await other(page).press('Enter');
  await expect(other(second)).toHaveAttribute('aria-pressed','true');
  const saved=second.locator('[data-filter=salvos]');
  await saved.press('Enter');
  await expect(second.locator('#creator-feed article')).toHaveCount(2);
  await favorite(second).focus();
  await favorite(page).press('Enter');
  await expect(second.locator('#creator-feed article')).toHaveCount(1);
  await expect(other(second)).toBeFocused();
  await other(page).press('Enter');
  await expect(second.getByRole('heading',{name:'Sua lista está vazia.'})).toBeVisible();
  await expect(saved).toBeFocused();
  await expect(saved).toHaveAttribute('aria-pressed','true');
});

test('remover um salvo em outra aba não puxa a rolagem do Creator',async({context,page})=>{
  await page.setViewportSize({width:390,height:700});
  await context.route('https://**/*',route=>route.abort());
  await context.route('**/creator.json',route=>route.fulfill({json:{channels:{},videos:[]}}));
  await context.route('**/posts.json',route=>route.fulfill({json:[
    {title:'Primeiro salvo',category:'resenha'},{title:'Segundo salvo',category:'games'}
  ]}));
  await context.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
  await page.goto('/');
  const other=await context.newPage();
  await other.goto('/');
  const first=p=>p.locator('#creator-feed').getByRole('button',{name:'Salvar: Primeiro salvo'});
  const second=page.locator('#creator-feed').getByRole('button',{name:'Salvar: Segundo salvo'});
  await first(other).press('Enter');
  await other.locator('#creator-feed').getByRole('button',{name:'Salvar: Segundo salvo'}).press('Enter');
  await page.bringToFront();
  await page.locator('h1').press('Shift');
  await expect(page.locator('html')).toHaveClass(/\bquarto\b/);
  await page.evaluate(()=>document.fonts.ready);
  await page.addStyleTag({content:'html,body{overflow-anchor:none!important;scroll-behavior:auto!important}'});
  await page.locator('[data-filter=salvos]').press('Enter');
  await expect(first(page)).toHaveAttribute('aria-pressed','true');
  await first(page).focus();
  await expect(first(page)).toBeFocused();
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await expect(first(page)).not.toBeInViewport();
  await first(other).press('Enter');
  await expect(first(page)).toHaveCount(0);
  await expect(second).toBeFocused();
  expect(await page.evaluate(()=>Math.abs(window.scrollY))).toBeLessThanOrEqual(2);
});

test('alterar favoritos em outra aba mantém o foco em Limpar busca quando a ação continua disponível',async({context,page})=>{
  await page.setViewportSize({width:320,height:640});
  await context.route('https://**/*',r=>r.abort());
  await context.route('**/creator.json',r=>r.fulfill({json:{videos:[]}}));
  await context.route('**/posts.json',r=>r.fulfill({json:[{title:'Minha história',category:'resenha'}]}));
  const other=await context.newPage();
  await other.goto('/#conteudo');
  await page.goto('/#conteudo');
  await page.bringToFront();
  await page.locator('[data-filter=salvos]').press('Enter');
  const input=page.locator('#creator-search');
  await input.fill('inexistente');
  const clear=page.locator('#creator-feed').getByRole('button',{name:'Limpar busca'});
  await clear.focus();
  await page.evaluate(()=>window.addEventListener("storage",e=>{
    if(e.key==="gt-saved-v1")window.savedChanged=true;
  }));
  await other.locator('#creator-feed [data-save-content]').press('Enter');
  await page.waitForFunction(()=>window.savedChanged===true,null,{timeout:5000});
  await expect(clear).toBeFocused({timeout:1500});
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await expect(page.locator('#creator-feed article')).toContainText('Minha história');
});
