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
