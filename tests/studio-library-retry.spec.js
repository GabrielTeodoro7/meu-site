const {test,expect}=require('@playwright/test');

test('Studio retries the library without reloading, discarding a draft or writing to GitHub',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let attempts=0,api=0;
  await page.route('https://api.github.com/**',r=>{api++;return r.abort();});
  await page.route('**/posts.json',r=>{
    attempts++;
    if(attempts===1)return r.fulfill({status:503});
    if(attempts===2)return r.fulfill({json:{invalid:true}});
    return r.fulfill({json:[{title:'Publicação existente',date:'2026-12-08',text:'Texto da publicação.'}]});
  });
  let navigations=0;
  page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++;});
  await page.goto('/admin.html');
  const retry=page.getByRole('button',{name:'Tentar carregar publicações novamente'});
  const library=page.locator('#studio-posts');
  const draft=page.locator('#text');
  await expect(library).toContainText('Não foi possível carregar');
  await draft.fill('Rascunho em andamento.');
  await retry.press('Enter');
  await expect.poll(()=>attempts).toBe(2);
  await expect(library).toContainText('Não foi possível carregar');
  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(library.getByText('Publicação existente',{exact:true})).toBeVisible();
  await expect(retry).toBeHidden();
  await expect(page.getByRole('heading',{name:'Publicações existentes'})).toBeFocused();
  await expect(draft).toHaveValue('Rascunho em andamento.');
  expect(navigations).toBe(1);
  expect(api).toBe(0);
});

test('Studio distinguishes a successful empty library from a load failure',async({page})=>{
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/admin.html');
  await expect(page.locator('#studio-posts')).toHaveText('Nenhuma publicação.');
  await expect(page.getByRole('button',{name:'Tentar carregar publicações novamente'})).toBeHidden();
});
