const {test,expect}=require('@playwright/test');

test('Studio clears both unsent tokens when hidden without losing the draft',async({page})=>{
  let apiCalls=0;
  await page.route('https://api.github.com/**',route=>{apiCalls++;return route.abort();});
  await page.goto('/admin.html');
  const draft=page.getByLabel('Texto do post');
  const fields=[page.locator('#token'),page.locator('#cfg-token')];
  await draft.fill('Conteúdo de teste, ainda em revisão.');
  for(const id of ['post-direct','config-direct']) await page.locator('#'+id+' summary').click();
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

for(const width of [320,1280]){
  test(`Studio prioritizes token-free editing and clears optional inputs on closing at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:800});
    let apiCalls=0;
    await page.route('https://api.github.com/**',route=>{apiCalls++;return route.abort();});
    await page.goto('/admin.html');
    await expect(page.getByRole('button',{name:'Gerar arquivos para baixar'})).toBeVisible();
    await expect(page.locator('#cfg-download')).toBeEnabled();
    const draft=page.getByLabel('Texto do post');
    await draft.fill('Rascunho preservado.');
    const channel=page.locator('#cfg-tiktok');
    await channel.fill('https://www.tiktok.com/@exemplo');
    for(const [id,field] of [['post-direct','#token'],['config-direct','#cfg-token']]){
      const input=page.locator(field), summary=page.locator('#'+id+' summary');
      await expect(input).toBeHidden();
      await summary.focus();
      await summary.press('Enter');
      await expect(input).toBeVisible();
      await input.fill('apenas-uma-fixture');
      await summary.press('Space');
      await expect(input).toBeHidden();
      await expect(input).toHaveValue('');
      await expect(summary).toBeFocused();
      expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    await expect(draft).toHaveValue('Rascunho preservado.');
    await expect(channel).toHaveValue('https://www.tiktok.com/@exemplo');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    expect(apiCalls).toBe(0);
  });
}
