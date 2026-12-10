const {test,expect}=require('@playwright/test');

test('JARVIS guides a collab proposal without treating professional contact as a partnership',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://api.github.com/**',r=>r.fulfill({status:503,body:'Unavailable'}));
  await page.goto('/');
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const q=dialog.getByLabel('Sua pergunta');
  const lastReply=dialog.locator('#gt-chat-log p').last();
  const ask=async text=>{await q.fill(text);await q.press('Enter');};
  await ask('Como funciona uma collab?');
  await dialog.getByRole('button',{name:'O que mando?',exact:true}).click();
  await expect(lastReply).toContainText('o papel de cada lado');
  await ask('Qual o contato?');
  await expect(lastReply).toContainText('Use o canal oficial');
  await expect(lastReply.getByRole('link',{name:'Ver Parcerias'})).toHaveAttribute('href','#parcerias');
  await ask('Qual o contato profissional?');
  await expect(lastReply.getByRole('link',{name:'Abrir o Modo Pro'})).toHaveAttribute('href','pro.html');
  await ask('Onde mando a proposta de parceria?');
  await lastReply.getByRole('link',{name:'Ver Parcerias'}).press('Enter');
  await expect(page.getByRole('heading',{name:'Parcerias e collabs.'})).toBeFocused();
  await expect(page).toHaveURL(/#parcerias$/);
});
