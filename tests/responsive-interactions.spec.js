const {test,expect}=require('@playwright/test');

async function visibleArea(locator, height) {
  await expect(locator).toBeVisible();
  const r=await locator.boundingBox();
  expect(r.y).toBeGreaterThanOrEqual(0);
  expect(r.y+r.height).toBeLessThanOrEqual(height+1);
}
for(const [width,height] of [[320,640],[844,390]]){
  test('controls stay reachable with a short viewport or cramped width: '+width,async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.setViewportSize({width,height});
    await page.goto('/');
    await page.locator('#creator-menu').click();
    const menu=page.locator('#creator-nav.open');
    await expect(menu).toBeVisible();
    expect(await menu.locator('a').evaluateAll(items=>Math.min(...items.map(a=>a.getBoundingClientRect().height)))).toBeGreaterThanOrEqual(44);
    await menu.getByRole('link',{name:'Conteúdo',exact:true}).click();
    await expect(page.locator('#creator-menu')).toHaveAttribute('aria-expanded','false');
    await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).click();
    const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
    await dialog.getByText('Painel GT',{exact:true}).click();
    const input=dialog.getByLabel('Sua pergunta');
    await input.fill('Onde jogo Arcade?');
    await input.press('Enter');
    await visibleArea(input,height);
    await visibleArea(dialog.getByRole('button',{name:'Fechar chat'}),height);
    expect(await dialog.evaluate(d=>d.scrollHeight-d.clientHeight)).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await page.goto('/pro.html');
    await page.locator('#menu-toggle').click();
    await expect(page.locator('.tabs.open')).toBeVisible();
    expect(await page.locator('.topbar>.admin-link').evaluate(a=>a.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    await page.goto('/admin.html');
    const studio=page.locator('.studio-head .studio-actions');
    expect(await studio.locator('a,button').evaluateAll(items=>Math.min(...items.map(a=>a.getBoundingClientRect().height)))).toBeGreaterThanOrEqual(44);
  });
}

for(const [path,button,nav,label,role,target,hash] of [
  ['/', '#creator-menu','#creator-nav','Conteúdo','link','#conteudo h2','#conteudo'],
  ['/pro.html','#menu-toggle','#site-nav','Conquistas','button','#panel-conquistas h2','#conquistas'],
]){
  test(path+' mobile keyboard keeps focus after Escape and after selecting a section',async({page})=>{
    await page.setViewportSize({width:320,height:640});
    await page.goto(path);
    const menu=page.locator(button);
    const item=page.locator(nav).getByRole(role,{name:label,exact:true});
    await menu.press('Enter');
    await expect(menu).toHaveAttribute('aria-expanded','true');
    await item.focus();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded','false');
    await expect(menu).toBeFocused({timeout:1200});
    await menu.press('Enter');
    await item.press('Enter');
    await expect(menu).toHaveAttribute('aria-expanded','false');
    expect(new URL(page.url()).hash).toBe(hash);
    const heading=page.locator(target);
    await expect(heading).toBeFocused({timeout:1200});
    await expect(heading).toBeInViewport();
  });
}

test.describe('Creator touch menu',()=>{
  test.use({hasTouch:true,isMobile:true,colorScheme:'dark',viewport:{width:390,height:844}});

  test('tapping outside dismisses it without stealing control focus',async({page})=>{
    await page.goto('/');
    const menu=page.locator('#creator-menu');
    await menu.tap();
    await expect(menu).toHaveAttribute('aria-expanded','true');
    await page.locator('.creator-hero h1').tap();
    await expect(menu).toHaveAttribute('aria-expanded','false',{timeout:1500});
    await expect(page.locator('#creator-nav')).toBeHidden();
    await menu.tap();
    const theme=page.locator('#theme-toggle');
    await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
    await theme.tap();
    await expect(menu).toHaveAttribute('aria-expanded','false');
    await expect(theme).toBeFocused();
    await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  });
});

test('Creator mobile menu stays closed when returning from the wide layout',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const menu=page.locator('#creator-menu');
  const nav=page.locator('#creator-nav');
  await menu.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded','true');

  await page.setViewportSize({width:1101,height:844});
  await expect(menu).toBeHidden();
  await expect(nav.getByRole('link',{name:'Conteúdo',exact:true})).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded','false');

  await page.setViewportSize({width:1100,height:844});
  await expect(menu).toBeVisible();
  await expect(nav).toBeHidden();
  await menu.press('Enter');
  await expect(nav).toBeVisible();
});

test('Modo Pro does not reopen the mobile menu after a wide layout',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/pro.html');
  const menu=page.locator('#menu-toggle');
  const nav=page.locator('#site-nav');
  await menu.press('Enter');
  const item=nav.getByRole('button',{name:'Conquistas',exact:true});
  await page.keyboard.press('Tab');
  await expect(item).toBeVisible();
  await item.focus();

  await page.setViewportSize({width:1201,height:844});
  await expect(menu).toBeHidden();
  await expect(item).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded','false',{timeout:1200});

  await page.setViewportSize({width:1200,height:844});
  await expect(menu).toBeVisible();
  await expect(nav).toBeHidden();
  await menu.press('Enter');
  await item.press('Enter');
  await expect(page.locator('#panel-conquistas h2')).toBeFocused();
  await expect(nav).toBeHidden();
});

test('Creator closes its mobile menu when Tab moves to the next control',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto('/');
  const menu=page.locator('#creator-menu');
  const nav=page.locator('#creator-nav');
  await menu.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded','true');
  await nav.locator('a').last().focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#theme-toggle')).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded','false',{timeout:1500});
  await expect(nav).toBeHidden();
});

test('Modo Pro closes the mobile menu after Tab, without interrupting project navigation',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://api.github.com/**',route=>route.fulfill({json:[]}));
  await page.goto('/pro.html');
  const menu=page.locator('#menu-toggle');
  const nav=page.locator('#site-nav');
  await menu.press('Enter');
  await nav.getByRole('button',{name:'Conquistas',exact:true}).focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#theme-toggle')).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded','false',{timeout:1500});
  await expect(nav).toBeHidden();
  await menu.press('Enter');
  await nav.getByRole('button',{name:'Projetos',exact:true}).press('Enter');
  await expect(page.locator('#panel-projetos h2')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('searchbox',{name:'Buscar projetos'})).toBeFocused();
});
