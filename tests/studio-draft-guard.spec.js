const {test,expect}=require('@playwright/test');

test('opening another post does not silently discard the current Studio draft',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {date:'2026-12-06',title:'Post A',text:'Texto original A.'},
    {date:'2026-12-07',title:'Post B',text:'Texto original B.'}
  ]}));
  await page.goto('/admin.html');
  const postA=page.locator('#studio-posts article').filter({hasText:'Post A'}).getByRole('button',{name:'Editar'});
  const postB=page.locator('#studio-posts article').filter({hasText:'Post B'}).getByRole('button',{name:'Editar'});
  await postA.click();
  await expect(page.locator('#title')).toHaveValue('Post A');
  await page.locator('#text').fill('Um rascunho que não pode sumir.');
  const prompts=[];
  page.on('dialog',async dialog=>{prompts.push(dialog.message());await dialog.dismiss()});
  await postB.click();
  await expect(page.locator('#title')).toHaveValue('Post A');
  await expect(page.locator('#text')).toHaveValue('Um rascunho que não pode sumir.');
  expect(prompts).toHaveLength(1);
});

test('a clean draft switches silently and a confirmed reset starts fresh without GitHub',async({page})=>{
  let apiCalls=0;
  await page.route('https://api.github.com/**',r=>{apiCalls++;return r.abort()});
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {date:'2026-12-06',title:'Post A',text:'Texto original A.'},
    {date:'2026-12-07',title:'Post B',text:'Texto original B.'}
  ]}));
  await page.goto('/admin.html');
  const prompts=[];
  page.on('dialog',async dialog=>{prompts.push(dialog.message());await dialog.accept()});
  const posts=page.locator('#studio-posts').getByRole('button',{name:'Editar'});
  await posts.nth(0).click();
  await posts.nth(1).click();
  await expect(page.locator('#title')).toHaveValue('Post B');
  expect(prompts).toHaveLength(0);
  await page.locator('#text').fill('Texto ainda não publicado');
  await page.locator('#cancel-edit').click();
  await expect(page.locator('#text')).toHaveValue('');
  expect(prompts).toEqual(['Descartar as alterações deste rascunho?']);
  expect(apiCalls).toBe(0);
});
