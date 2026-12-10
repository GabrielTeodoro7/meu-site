const {test,expect}=require('@playwright/test');

test('Studio warns before leaving unbacked changes without storing or publishing them',async({page})=>{
  test.setTimeout(15000);
  const github=[];
  await page.route('https://api.github.com/**',r=>{github.push(r.request().url());return r.abort()});
  await page.goto('/admin.html');
  const title=page.locator('#title');
  await title.click();
  await page.keyboard.type('Mudança não salva');
  const prompt=page.waitForEvent('dialog',{timeout:2500});
  page.once('dialog',d=>d.dismiss());
  await page.evaluate(()=>{setTimeout(()=>location.assign('./index.html'),0);});
  expect((await prompt).type()).toBe('beforeunload');
  await expect(title).toHaveValue('Mudança não salva');
  await page.getByText("Rascunho local",{exact:true}).click();
  const saved=page.waitForEvent('download');
  await page.locator('#export-draft').click();
  expect((await saved).suggestedFilename()).toBe('gt-rascunho.json');
  await page.evaluate(()=>{setTimeout(()=>location.assign('./index.html'),0);});
  await expect(page).toHaveURL(/index\.html$/);
  expect(github).toEqual([]);
});
