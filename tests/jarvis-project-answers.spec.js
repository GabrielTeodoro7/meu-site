const {test,expect}=require('@playwright/test');

test('JARVIS explains verified projects and offers direct portfolio links',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const traffic=[];
  await page.route('https://api.github.com/**',r=>r.fulfill({status:503,body:'Unavailable'}));
  page.on('request',request=>traffic.push([request.url(),request.method()]));
  await page.goto('/');
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta');
  async function ask(q){
    await input.fill(q);
    await input.press('Enter');
  }
  await ask('Qual é o projeto PedeON?');
  await expect(dialog.locator('#gt-chat-log')).toContainText('sem lançamento comercial',{timeout:1500});
  await expect(dialog.getByRole('link',{name:'Ver PedeON no Modo Pro'})).toHaveAttribute('href','pro.html#projeto-pedeon');
  await ask('O que é o Launch Control?');
  await expect(dialog.locator('#gt-chat-log')).toContainText('oficinas e fornecedores');
  await expect(dialog.getByRole('link',{name:'Ver LaunchControl no Modo Pro'})).toHaveAttribute('href','pro.html#projeto-launchcontrol');
  await ask('E o Aprimore?');
  await expect(dialog.locator('#gt-chat-log')).toContainText('React 19, TypeScript, TanStack Start e Supabase');
  expect(traffic.every(([url,method])=>method==='GET'&&!url.includes('Qual%20'))).toBe(true);
  await dialog.getByRole('link',{name:'Ver Aprimore no Modo Pro'}).press('Enter');
  await expect(page).toHaveURL(/pro\.html#projeto-aprimore$/);
  await expect(page.getByRole('heading',{name:'Aprimore 6.0',exact:true})).toBeFocused();
});

test('the Pro answer offers starter choices for known projects',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta');
  await input.fill('Me mostra os projetos');
  await input.press('Enter');
  await dialog.getByRole('button',{name:'PedeON',exact:true}).click({timeout:1500});
  await expect(dialog.getByRole('link',{name:'Ver PedeON no Modo Pro'})).toBeVisible();
});
