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
