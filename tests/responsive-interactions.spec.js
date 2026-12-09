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
