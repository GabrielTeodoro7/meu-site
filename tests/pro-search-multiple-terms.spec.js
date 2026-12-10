const {test,expect}=require('@playwright/test');

test('Pro matches every search term in any order and avoids duplicating a highlighted project',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://api.github.com/**',route=>{
    const path=new URL(route.request().url()).pathname;
    return route.fulfill({json:path.endsWith('/repos')?[
      {name:'projeto-integrador',description:'Spring para oficinas'},
      {name:'Apenas Spring',description:'Tecnologia de exemplo'}
    ]:{}});
  });
  await page.goto('/pro.html#projetos');
  const panel=page.locator('#panel-projetos');
  const search=panel.getByRole('searchbox',{name:'Buscar projetos'});
  const status=panel.getByRole('status');
  await search.fill('OFICINAS    SPRÍNG');
  await expect(status).toHaveText('1 projeto encontrado');
  await expect(panel.getByRole('heading',{name:'LaunchControl',exact:true})).toBeVisible();
  await expect(panel.getByRole('heading',{name:'projeto-integrador',exact:true})).toBeHidden();
  await expect(panel.getByRole('heading',{name:'Apenas Spring',exact:true})).toBeHidden();
  await search.fill('spring oficina inexistente');
  await expect(status).toHaveText('Nenhum projeto encontrado na lista disponível.');
});

test('Pro Resenha also matches terms separated across a title and text',async({page})=>{
  await page.route('**/posts.json',route=>route.fulfill({json:[{title:'Uma manhã de testes',text:'Notas do laboratório.'}]}));
  await page.goto('/pro.html#resenha');
  const panel=page.locator('#panel-resenha');
  await panel.getByRole('searchbox').fill('laboratorio manha');
  await expect(panel.getByRole('status')).toHaveText('1 publicação encontrada');
  await expect(panel.getByRole('heading',{name:'Uma manhã de testes'})).toBeVisible();
});
