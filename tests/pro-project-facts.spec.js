const {test,expect}=require('@playwright/test');

test('About distinguishes the two Java stacks and LaunchControl says what it does',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://api.github.com/**',r=>r.fulfill({status:503,body:'Unavailable'}));
  await page.goto('/pro.html#sobre');
  const about=page.locator('#panel-sobre');
  await expect(about).toContainText('Jakarta Servlet no Aprimore e Spring Boot no LaunchControl');
  await about.getByRole('link',{name:'LaunchControl',exact:true}).press('Enter');
  const heading=page.getByRole('heading',{name:'LaunchControl',exact:true});
  await expect(heading).toBeFocused();
  const card=page.locator('#featured-projects article').filter({has:heading});
  await expect(card).toContainText('solicitações de manutenção e orçamentos');
  await expect(card).toContainText('clientes, oficinas e fornecedores');
  await expect(card.getByRole('link',{name:/Ver no GitHub/})).toHaveAttribute('href','https://github.com/GabrielTeodoro7/projeto-integrador');
});

test('the portfolio distinguishes a working prototype from a commercial launch',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://api.github.com/**',r=>r.fulfill({status:503,body:'Unavailable'}));
  await page.goto('/pro.html#sobre');
  await page.locator('#panel-sobre').getByRole('link',{name:'PedeON by GATEON'}).press('Enter');
  const heading=page.getByRole('heading',{name:'PedeON by GATEON',exact:true});
  await expect(heading).toBeFocused();
  const card=page.locator('#featured-projects article').filter({has:heading});
  await expect(card).toContainText('Em desenvolvimento',{timeout:1500});
  await expect(card).toContainText('protótipo demonstrativo');
  await expect(card).toContainText('painel conectado ao Supabase');
  await expect(card).toContainText('Sem lançamento comercial');
  await expect(card.getByRole('link',{name:/Ver no GitHub/})).toHaveAttribute('href','https://github.com/GabrielTeodoro7/PedeON-by-GATEON');
  await page.locator('#menu-toggle').click();
  await page.locator('#site-nav').getByRole('button',{name:'Conquistas'}).press('Enter');
  const awards=page.locator('#panel-conquistas');
  await expect(awards).toContainText('Projetos com código publicado');
  await expect(awards).not.toContainText('projetos completos');
});
