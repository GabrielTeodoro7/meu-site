const {test,expect}=require('@playwright/test');

test.describe('Navegação essencial do portfólio sem JavaScript',()=>{
  test.use({javaScriptEnabled:false});
  for(const width of [320,390,1366]){
    test('Projetos e contato continuam no cabeçalho a '+width,async({page})=>{
      await page.setViewportSize({width,height:760});
      await page.goto('/pro.html');
      const nav=page.getByRole('navigation',{name:'Atalhos do portfólio'});
      const projects=nav.getByRole('link',{name:'Projetos'});
      const contact=nav.getByRole('link',{name:'Contato'});
      for(const link of [projects,contact]){
        await expect(link).toBeInViewport({ratio:1});
        expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
      }
      await projects.press('Enter');
      await expect(page).toHaveURL(/#panel-projetos$/);
      await expect(page.locator('#panel-projetos h2').first()).toBeInViewport();
      await contact.click();
      await expect(page).toHaveURL(/#contato$/);
      await expect(page.locator('#contato h2')).toBeInViewport();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
});

test('o cabeçalho funciona quando app.js não carrega e não duplica atalhos quando volta',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/app.js?*',r=>r.abort());
  await page.goto('/pro.html');
  const nav=page.getByRole('navigation',{name:'Atalhos do portfólio'});
  await expect(nav.getByRole('link',{name:'Contato'})).toBeVisible();
  await expect(page.locator('#menu-toggle')).toBeHidden();
  await nav.getByRole('link',{name:'Contato'}).click();
  await expect(page.locator('#contato h2')).toBeInViewport();
  await page.unroute('**/app.js?*');
  await page.goto('/pro.html');
  await expect(page.locator('.pro-basic-nav')).toBeHidden();
  await page.getByRole('button',{name:'Menu',exact:true}).click();
  await expect(page.getByRole('navigation',{name:'Seções do site'}).getByRole('link',{name:'Contato'})).toBeVisible();
});
