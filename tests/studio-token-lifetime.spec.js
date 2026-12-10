const {test,expect}=require('@playwright/test');

test('Studio clears both unsent tokens when hidden without losing the draft',async({page})=>{
  let apiCalls=0;
  await page.route('https://api.github.com/**',route=>{apiCalls++;return route.abort();});
  await page.goto('/admin.html');
  const draft=page.getByLabel('Texto do post');
  const fields=[page.locator('#token'),page.locator('#cfg-token')];
  await draft.fill('Conteúdo de teste, ainda em revisão.');
  for(const field of fields) await field.fill('fixture-sem-credencial');
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:false});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  for(const field of fields) await expect(field).toHaveValue('fixture-sem-credencial');
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
  });
  for(const field of fields) await expect(field).toHaveValue('');
  await expect(draft).toHaveValue('Conteúdo de teste, ainda em revisão.');
  expect(apiCalls).toBe(0);
});
