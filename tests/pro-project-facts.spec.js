const {test,expect}=require('@playwright/test');

test('About distinguishes the two application stacks and LaunchControl says what it does',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://api.github.com/**',r=>r.fulfill({status:503,body:'Unavailable'}));
  await page.goto('/pro.html#sobre');
  const about=page.locator('#panel-sobre');
  await expect(about).toContainText('React e TypeScript no Aprimore e Spring Boot no LaunchControl');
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

for(const width of [320,390,1280]){
  test(`LaunchControl evidence is reachable by keyboard at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:720});
    await page.route('https://api.github.com/**',r=>r.fulfill({status:503,body:'Unavailable'}));
    await page.goto('/pro.html#sobre');
    await page.getByRole('link',{name:'LaunchControl',exact:true}).press('Enter');
    const card=page.locator('#featured-projects article').filter({has:page.getByRole('heading',{name:'LaunchControl',exact:true})});
    await expect(card.getByRole("heading",{name:"LaunchControl",exact:true})).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(card.getByRole('link',{name:/Ver no GitHub/})).toBeFocused();
    await page.keyboard.press('Tab');
    const pitch=card.getByRole('link',{name:/Assistir ao pitch/});
    await expect(pitch).toBeFocused();
    await expect(pitch).toHaveAttribute('href','https://youtu.be/C5ngAb8KTms');
    await page.keyboard.press('Tab');
    const summary=card.locator('summary');
    await expect(summary).toBeFocused();
    await page.keyboard.press('Enter');
    const mobile=card.getByRole('link',{name:'Menu no celular'});
    const password=card.getByRole('link',{name:'Feedback das regras de senha'});
    const credits=card.getByRole('link',{name:'Créditos de desenvolvimento',exact:true});
    const originators=card.getByRole('link',{name:'Idealizadores do LaunchControl',exact:true});
    await expect(credits.locator('..')).toContainText('Equipe de desenvolvimento: Gabriel Teodoro, Ana Letícia e Miguel Luiz.');
    await expect(originators.locator('..')).toContainText('Projeto acadêmico da UNICEPLAC.');
    for(const [link,href] of [
      [mobile,'commit/d30c71cd461e8ded53d51f4c6d0fc25d3cbe3499'],
      [password,'commit/0dce9f35876c776b337e73297be972100426d321'],
      [credits,'blob/19cfea597960d302478e7f9d2a38a4ec270da13d/README.md#L280-L288'],
      [originators,'blob/19cfea597960d302478e7f9d2a38a4ec270da13d/LaunchControl/backend/src/main/resources/static/home.js#L441-L478']
    ]){
      await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
      await expect(link).toHaveAttribute('href',`https://github.com/GabrielTeodoro7/projeto-integrador/${href}`);
    }
    await expect(card).toContainText('Gabriel Teodoro, Ana Letícia e Miguel Luiz');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

for(const width of [320,1280]){
  test(`Aprimore explains the project and offers a keyboard-accessible technical link at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:720});
    await page.route('https://api.github.com/**',r=>r.fulfill({status:503,body:'Unavailable'}));
    await page.goto('/pro.html#projeto-aprimore');
    const heading=page.getByRole('heading',{name:'Aprimore 6.0',exact:true});
    const card=page.locator('#featured-projects article').filter({has:heading});
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    await expect(card).toContainText('atividades, rotina escolar e recursos de acessibilidade',{timeout:1500});
    await expect(card).toContainText('React 19, TypeScript, TanStack Start e Tailwind CSS');
    const source=card.getByRole('link',{name:/Ver no GitHub/});
    const docs=card.getByRole('link',{name:/Ver documentação técnica/});
    await page.keyboard.press('Tab');
    await expect(source).toBeFocused();
    await expect(source).toHaveAttribute('href','https://github.com/GabrielTeodoro7/aprimore6.0');
    await page.keyboard.press('Tab');
    await expect(docs).toBeFocused();
    await expect(docs).toHaveAttribute('href',/^https:\/\/github\.com\/GabrielTeodoro7\/aprimore6\.0\/blob\/[a-f0-9]{40}\/aprimore6\.0\/README\.md#L1-L20$/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
