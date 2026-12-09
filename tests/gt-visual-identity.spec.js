const {test,expect}=require('@playwright/test');

test('visual language stays in Creator and preserves its local theme controls',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const stage=page.locator('#creator-stage');
  await expect(stage).toContainText('JOGOS / RESENHA / VIDA REAL');
  const original=await stage.evaluate(e=>getComputedStyle(e).backgroundImage);
  expect(original).toContain('radial-gradient');
  await page.getByRole('button',{name:'Personalizar experiência'}).click();
  await page.getByLabel('Cor de destaque').selectOption('amber');
  await expect.poll(()=>stage.evaluate(e=>getComputedStyle(e).backgroundImage)).not.toBe(original);
  await page.keyboard.press('Escape');
  await expect(page.locator('#creator-map-title')).toBeVisible();
  await expect(page.locator('#fe h2')).toContainText('FÉ CATÓLICA');
  await page.goto('/pro.html');
  await expect(page.locator('#creator-stage')).toHaveCount(0);
});
