const {test,expect}=require('@playwright/test');
test('the local guide goes to the Catholic section and filters its catalog content',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {title:'Reflexão de teste',text:'Teste',category:'fe'},
    {title:'Resenha de teste',text:'Teste',category:'resenha'}
  ]}));
  await page.goto('/#conteudo');
  const launch=page.getByRole('link',{name:'Por onde começar?'});
  const dialog=page.getByRole('dialog',{name:'Seu rolê no GT'});
  const choose=dialog.getByRole('button',{name:'Quero explorar a fé'});
  await launch.press('Enter');
  await expect(choose).toBeVisible({timeout:1500});
  await choose.press('Enter');
  await expect(dialog.getByRole('heading',{name:'Fé católica no GT'})).toBeFocused();
  await dialog.getByRole('link',{name:'Visitar a seção Fé católica'}).press('Enter');
  await expect(page).toHaveURL(/#fe$/);
  await expect(page.locator('#fe h2')).toBeFocused();
  await page.locator('#creator-search').fill('outro termo');
  await launch.press('Enter');
  await choose.press('Enter');
  await dialog.getByRole('link',{name:'Ver conteúdos de fé'}).press('Enter');
  await expect(page).toHaveURL(/#conteudo$/);
  await expect(page.locator('#conteudo h2')).toBeFocused();
  await expect(page.locator('#creator-search')).toHaveValue('');
  await expect(page.locator('[data-filter="fe"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#creator-feed').getByRole('heading',{name:'Reflexão de teste'})).toBeVisible();
  await expect(page.locator('#creator-feed').getByRole('heading',{name:'Resenha de teste'})).toHaveCount(0);
});

test('a late hash notification for the current section does not stop the guide',async({page})=>{
  await page.goto('/#fe');
  const launch=page.getByRole('link',{name:'Por onde começar?'});
  await page.route('**/creator-guide.js?*',async r=>{
    await page.evaluate(()=>{
      const current=new URL(location.href), previous=new URL(current);
      previous.hash='#conteudo';
      window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:previous.href,newURL:current.href}));
    });
    await r.continue();
  });
  await launch.press('Enter');
  await expect(page.getByRole('dialog',{name:'Seu rolê no GT'})).toBeVisible({timeout:2500});
});
