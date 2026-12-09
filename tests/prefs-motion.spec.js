const {test,expect}=require('@playwright/test');

test('settings entrance is loaded only on request and respects reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  const paths=[];
  page.on('request',r=>paths.push(new URL(r.url()).pathname));
  await page.goto('/',{waitUntil:'networkidle'});
  expect(paths.some(x=>x.endsWith('/prefs-motion.js'))).toBe(false);
  await page.getByRole('button',{name:'Personalizar experiência'}).click();
  const dialog=page.getByRole('dialog',{name:'Personalizar experiência'});
  await expect(dialog).toBeVisible();
  expect(paths.some(x=>x.endsWith('/prefs-motion.js'))).toBe(true);
  await expect(dialog).toHaveCSS('animation-name','jarvisPrefsIn');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(dialog).toHaveCSS('animation-name','none');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});
