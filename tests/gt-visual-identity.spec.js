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

for(const width of [320,1280]){
  test(`Creator cover keeps its background without color-mix at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:720});
    await page.route('**/creator.css?*',async route=>{
      const response=await route.fetch();
      const css=await response.text();
      // A browser without color-mix ignores the enhanced background declaration.
      const parsed=css.replace(/(\.creator-stage\{[^}]*?)background(?:-image)?:[^;]*color-mix\([^;]*;/,'$1');
      expect(parsed).not.toBe(css);
      await route.fulfill({response,body:parsed});
    });
    await page.goto('/');
    const stage=page.locator('#creator-stage');
    await expect(stage.getByText('TH.')).toBeVisible();
    await expect(stage).toHaveCSS('background-color','rgb(17, 28, 43)',{timeout:1200});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}
