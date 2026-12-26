const {test,expect}=require('@playwright/test');

test('Creator: movimento real e checkbox seguem o aparelho sem salvar a pausa',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.locator('#gt-customize').click();
  const motion=page.getByRole('checkbox',{name:'Ativar animações'});
  await expect(motion).toBeChecked();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('#anima')).toHaveText('Ligar animação');
  await expect(motion).not.toBeChecked({timeout:2500});
  await page.locator('#gt-accent').selectOption('violet');
  expect(await page.evaluate(()=>localStorage.getItem('gt-motion-pref'))).toBeNull();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(motion).toBeChecked();
});

test('Creator: ligar ou parar pela caixa mantém a mesma escolha do botão',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.locator('#gt-customize').click();
  const motion=page.getByRole('checkbox',{name:'Ativar animações'}), root=page.locator('html');
  await expect(motion).not.toBeChecked({timeout:2500});
  await motion.check();
  await expect(root).toHaveAttribute('data-serra','');
  expect(await page.evaluate(()=>localStorage.getItem('gt-motion-pref'))).toBe('sempre');
  await motion.uncheck();
  await expect(root).not.toHaveAttribute('data-serra');
  expect(await page.evaluate(()=>localStorage.getItem('gt-motion-pref'))).toBe('off');
});
