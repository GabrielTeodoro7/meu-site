const {test,expect}=require('@playwright/test');

test('JARVIS opens and focuses the section from a chat reply',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto('/');
  const mascot=page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'});
  await mascot.press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta');
  await input.fill('Como eu jogo Memória?');
  await input.press('Enter');
  await dialog.getByRole('link',{name:'Abrir Memória de Sinais'}).press('Enter');
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/#gt-memory$/);
  const heading=page.locator('#memory-title');
  await expect(heading).toBeFocused({timeout:1500});
  await expect(heading).toBeInViewport();
  await page.keyboard.press('Tab');
  await expect(page.locator('#memory-start')).toBeFocused();
});

test('JARVIS briefing keeps modified links native and focuses a direct destination',async({page})=>{
  await page.goto('/');
  const mascot=page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'});
  await mascot.press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await dialog.getByText('Painel GT',{exact:true}).click();
  const link=dialog.getByRole('link',{name:'Agenda GT',exact:true});
  await link.dispatchEvent('click',{ctrlKey:true,bubbles:true,cancelable:true});
  await expect(dialog).toBeVisible({timeout:1500});
  await link.press('Enter');
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/#aovivo$/);
  await expect(page.locator('#aovivo h2')).toBeFocused();
  await expect(page.locator('#aovivo h2')).toBeInViewport();
});
