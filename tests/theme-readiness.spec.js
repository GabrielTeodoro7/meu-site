const {test,expect}=require('@playwright/test');

for(const path of ['/','/pro.html','/admin.html']){
  test('tema indisponível não oferece ação sem resposta: '+path,async({page})=>{
    await page.route('https://**/*',r=>r.abort());
    await page.route('**/theme.js?*',r=>r.abort());
    await page.goto(path);
    await expect(page.locator('#theme-toggle')).toBeDisabled({timeout:1500});
  });
}

test('trocar tema pelo teclado não espera o catálogo do Creator',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://**/*',r=>r.abort());
  let release;
  const gate=new Promise(resolve=>release=resolve);
  await page.route('**/creator.js?*',async r=>{await gate;await r.continue()});
  try{
    await page.goto('/',{waitUntil:'commit'});
    const theme=page.locator('#theme-toggle');
    await expect(theme).toBeVisible();
    await theme.press('Enter',{timeout:2500});
    await expect(theme).toHaveText('Tema: claro',{timeout:1500});
    await expect(theme).toBeFocused();
  }finally{release()}
  await page.waitForLoadState('load');
  await page.locator('#theme-toggle').press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
});
