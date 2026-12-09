const {test,expect}=require('@playwright/test');

test('visitor guide offers a short, local itinerary and loads only when asked',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const paths=[];
  page.on('request',r=>paths.push(new URL(r.url()).pathname));
  await page.goto('/',{waitUntil:'networkidle'});
  const launcher=page.getByRole('link',{name:'Por onde começar?'});
  expect(paths.some(x=>x.endsWith('/creator-guide.js'))).toBe(false);
  await launcher.focus();
  await launcher.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Seu rolê no GT'});
  await expect(dialog).toBeVisible();
  expect(paths.some(x=>x.endsWith('/creator-guide.js'))).toBe(true);
  await dialog.getByRole('button',{name:'Quero jogar'}).click();
  await expect(dialog.getByRole('heading',{name:'Uma pausa pra jogar'})).toBeFocused();
  await expect(dialog.getByRole('link')).toHaveCount(2);
  await dialog.getByRole('link',{name:/Memória de Sinais/}).click();
  await expect(page).toHaveURL(/#gt-memory$/);
  await expect(page.getByRole('heading',{name:'Memória de Sinais'})).toBeFocused();
  await expect(dialog).not.toBeVisible();
  await launcher.click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('link')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
});

test.describe('without JavaScript',()=>{
  test.use({javaScriptEnabled:false});
  test('guide link still reaches the native map',async({page})=>{
    await page.goto('/');
    await page.getByRole('link',{name:'Por onde começar?'}).click();
    await expect(page).toHaveURL(/#creator-map-title$/);
  });
});
