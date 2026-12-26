const {test,expect}=require('@playwright/test');

test('Modo Pro mantém a caixa de animação alinhada ao aparelho sem gravar preferência',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://api.github.com/**',route=>route.fulfill({json:[]}));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/pro.html');
  await expect(page.locator('#anima')).toHaveText('Parar animação');
  await page.locator('#gt-customize').click();
  const motion=page.getByRole('checkbox',{name:'Ativar animações'});
  await expect(motion).toBeChecked();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('#anima')).toHaveText('Ligar animação');
  await expect(motion).not.toBeChecked({timeout:2500});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(motion).toBeChecked();
  expect(await page.evaluate(()=>localStorage.getItem('gt-motion-pref'))).toBeNull();
});

test('Modo Pro preserva a escolha explícita de animação quando o aparelho muda',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','sempre'));
  await page.route('https://api.github.com/**',route=>route.fulfill({json:[]}));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/pro.html');
  await page.locator('#gt-customize').click();
  const motion=page.getByRole('checkbox',{name:'Ativar animações'});
  await expect(motion).toBeChecked();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('#anima')).toHaveText('Parar animação');
  await expect(motion).toBeChecked();
  expect(await page.evaluate(()=>localStorage.getItem('gt-motion-pref'))).toBe('sempre');
});
