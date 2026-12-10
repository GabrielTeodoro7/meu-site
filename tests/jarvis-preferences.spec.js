const {test,expect}=require('@playwright/test');

test('JARVIS opens the existing preferences without changing animation on its own', async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).press('Enter');
  const chat=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=chat.getByLabel('Sua pergunta');
  await input.fill('Como desligo as animações?');
  await input.press('Enter');
  await expect(chat.getByText(/A escolha fica só neste dispositivo/)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-gt-motion','on');
  await chat.getByRole('button',{name:'Abrir preferências'}).press('Enter');
  const prefs=page.getByRole('dialog',{name:'Personalizar experiência'});
  const control=prefs.getByLabel('Ativar animações');
  await expect(chat).not.toBeVisible();
  await expect(control).toBeFocused();
  await expect(control).toBeChecked();
  await control.press('Space');
  await expect(control).not.toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-gt-motion','off');
  await prefs.getByRole('button',{name:'Concluir'}).press('Enter');
  await expect(prefs).not.toBeVisible();
  await expect(page.getByRole('button',{name:'Personalizar experiência'})).toBeFocused();
  await expect(page).not.toHaveURL(/#gt-customize/);
});
