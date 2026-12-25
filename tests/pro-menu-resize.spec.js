const {test,expect}=require('@playwright/test');

test.beforeEach(async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
});

test('Menu do Pro recebe o foco quando a janela fica estreita',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/pro.html');
  const nav=page.getByRole('navigation',{name:'Seções do site'});
  const contact=nav.getByRole('link',{name:'Contato'});
  await contact.focus();
  await expect(contact).toBeFocused();
  await page.setViewportSize({width:390,height:844});
  const toggle=page.locator('#menu-toggle');
  await expect(toggle).toBeVisible();
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAccessibleName('Menu');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('button',{name:'Sobre mim'})).toBeFocused();
});

test('Navegação do Pro recebe o foco quando o botão Menu desaparece',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/pro.html');
  const toggle=page.getByRole('button',{name:'Menu',exact:true});
  await toggle.press('Enter');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await page.setViewportSize({width:1440,height:900});
  const nav=page.getByRole('navigation',{name:'Seções do site'});
  await expect(nav.getByRole('button',{name:'Sobre mim'})).toBeFocused();
  await expect(toggle).toBeHidden();
  await page.setViewportSize({width:390,height:844});
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
});

test('Redimensionar o Pro não move o foco de quem está em outro controle',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/pro.html');
  const theme=page.locator('#theme-toggle');
  await theme.focus();
  await expect(theme).toBeFocused();
  await page.setViewportSize({width:390,height:844});
  await expect(page.getByRole('button',{name:'Menu',exact:true})).toBeVisible();
  await expect(theme).toBeFocused();
});

test('O link de live do menu compacto devolve o foco à navegação quando some',async({page})=>{
  await page.setViewportSize({width:1200,height:800});
  await page.goto('/pro.html');
  const toggle=page.getByRole('button',{name:'Menu',exact:true});
  await toggle.press('Enter');
  const live=page.getByRole('link',{name:'Ao Vivo no Creator'});
  await live.focus();
  await expect(live).toBeFocused();
  await page.setViewportSize({width:1201,height:800});
  const nav=page.getByRole('navigation',{name:'Seções do site'});
  await expect(nav.getByRole('button',{name:'Sobre mim'})).toBeFocused();
  await expect(live).toBeHidden();
});
