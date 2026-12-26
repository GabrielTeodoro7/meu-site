const {test,expect}=require('@playwright/test');

test.beforeEach(async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
  await page.route('https://player.kick.com/**',r=>r.abort());
});

test('uma falha ao abrir o guia mostra como tentar de novo sem prender o teclado',async({page})=>{
  let attempts=0;
  await page.route('**/jarvis-chat.js?*',r=>++attempts===1?r.abort():r.continue());
  await page.goto('/');
  const button=page.locator('#gt-bot');
  const status=page.locator('#gt-bot-status');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await button.press('Enter');
  await expect(status).toHaveText('O guia não abriu. Selecione o rosto para tentar de novo.',{timeout:3000});
  await expect(status).toBeInViewport({ratio:1});
  await expect(status).toHaveAttribute('role','status');
  await expect(button).toBeFocused();
  await expect(dialog).toBeHidden();
  await button.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(status).toBeEmpty();
  expect(attempts).toBe(2);
});

test('uma falha atrasada não atrapalha quem já voltou à busca',async({page})=>{
  let release;
  const wait=new Promise(resolve=>release=resolve);
  await page.route('**/jarvis-chat.js?*',async r=>{await wait;await r.abort()});
  try{
    await page.goto('/');
    const button=page.locator('#gt-bot');
    const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-busy','true');
    await search.fill('resenha');
    release();
    await expect(button).toHaveAccessibleName(/tentar abrir/i);
    await expect(page.locator('#gt-bot-status')).toBeEmpty();
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('resenha');
  }finally{release();}
});
