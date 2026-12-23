const {test,expect}=require('@playwright/test');

test('unauthorized account cannot publish through Studio',async({page})=>{
 let writes=0;
 await page.route('https://api.github.com/**',async route=>{
  const req=route.request();
  if(req.method()!=='GET')writes++;
  if(new URL(req.url()).pathname==='/user')return route.fulfill({json:{id:123456,login:'unauthorized-test-user'}});
  return route.fulfill({status:403,json:{message:'Forbidden'}});
 });
 page.on('dialog',dialog=>dialog.accept());
 await page.goto('/admin.html');
 await page.locator('#title').fill('Publicação de teste');
 await page.locator('#text').fill('Conteúdo de teste sem publicação real.');
 await page.locator('#post-form button[type=submit]').click();
 await page.locator('#post-direct summary').click();
 await page.locator('#token').fill('github_pat_TEST_ONLY_NOT_A_REAL_TOKEN');
 await page.locator('#publish').click();
 await expect(page.locator('#status')).toContainText('Conta não autorizada');
 await expect(page.locator('#token')).toHaveValue('');
 expect(writes).toBe(0);
});

test('revoked token fails without write',async({page})=>{
 let writes=0;
 await page.route('https://api.github.com/**',route=>{
  if(route.request().method()!=='GET')writes++;
  return route.fulfill({status:401,json:{message:'Bad credentials'}});
 });
 page.on('dialog',dialog=>dialog.accept());
 await page.goto('/admin.html');
 await page.locator('#title').fill('Teste de token');
 await page.locator('#text').fill('Teste local.');
 await page.locator('#post-form button[type=submit]').click();
 await page.locator('#post-direct summary').click();
 await page.locator('#token').fill('github_pat_TEST_ONLY_REVOKED');
 await page.locator('#publish').click();
 await expect(page.locator('#status')).toContainText('Token inválido');
 await expect(page.locator('#token')).toHaveValue('');
 expect(writes).toBe(0);
});

for(const size of [{width:320,height:640},{width:390,height:844},{width:1440,height:900}]){
 test('preferências continuam funcionando sem abertura separada a '+size.width,async({page})=>{
  await page.setViewportSize(size);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.locator('#gt-customize').click();
  const settings=page.getByRole('dialog',{name:'Personalizar experiência'});
  await expect(settings).toBeVisible();
  await settings.locator('#gt-accent').selectOption('violet');
  await settings.getByLabel('Ativar animações').uncheck();
  await settings.locator('form button').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-accent','violet');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-accent','violet');
  await expect(page.getByRole('button',{name:'Ligar animação'})).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
 });
}
