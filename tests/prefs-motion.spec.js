const {test,expect}=require('@playwright/test');

test('settings entrance respects reduced motion without fetching the 3D renderer',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  const paths=[];
  page.on('request',r=>paths.push(new URL(r.url()).pathname));
  await page.goto('/',{waitUntil:'networkidle'});
  expect(paths.some(x=>x.endsWith('/cinematic-intro.js'))).toBe(false);
  await page.getByRole('button',{name:'Personalizar experiência'}).click();
  const dialog=page.getByRole('dialog',{name:'Personalizar experiência'});
  await expect(dialog).toBeVisible();
  expect(paths.some(x=>x.endsWith('/cinematic-intro.js'))).toBe(false);
  await expect(dialog).toHaveCSS('animation-name','jarvisPrefsIn');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(dialog).toHaveCSS('animation-name','none');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('site motion control also stops desktop hero and scroll reveals',async({page})=>{
  await page.setViewportSize({width:1365,height:850});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await expect(page.locator('.creator-header')).toHaveCSS('animation-name','jarvisEnter');
  await page.getByRole('button',{name:'Personalizar experiência'}).click();
  const settings=page.getByRole('dialog',{name:'Personalizar experiência'});
  await settings.getByLabel('Ativar animações').uncheck();
  await page.keyboard.press('Escape');
  await expect(page.locator('.creator-header')).toHaveCSS('animation-name','none');
  await expect(page.locator('.creator-hero-copy > h1')).toHaveCSS('animation-name','none');
  await expect(page.locator('#parcerias')).toHaveCSS('animation-name','none');
  await expect(page.locator('#parcerias h2')).toBeVisible();
});
