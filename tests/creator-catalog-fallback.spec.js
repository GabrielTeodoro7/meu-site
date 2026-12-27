const {test,expect}=require('@playwright/test');

async function checkFallback(page){
  const clips=page.getByRole('region',{name:'Melhores momentos.'});
  const channel=clips.getByRole('link',{name:/Vídeos no YouTube/});
  await expect(channel).toHaveAttribute('href','https://www.youtube.com/@ugabrielteodoro');
  await expect(channel).toBeVisible();
  await expect(clips.getByRole('searchbox')).toHaveCount(0);
  await expect(clips.getByRole('group',{name:'Filtrar conteúdo'})).toHaveCount(0);
  await expect(clips.getByText(/Carregando conteúdos/)).not.toBeVisible();
}

test('o visitante chega aos vídeos mesmo com JavaScript desativado',async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:320,height:640}});
  try{await page.goto('/#conteudo');await checkFallback(page);}
  finally{await page.close();}
});

test('falha no script não deixa a playlist parada em carregamento',async({page})=>{
  await page.setViewportSize({width:390,height:760});
  await page.route('**/creator.js?*',r=>r.abort('failed'));
  await page.goto('/#conteudo');
  await checkFallback(page);
});

test('busca e filtros ganham interação quando o script está disponível',async({page})=>{
  // O catálogo deve funcionar mesmo sem aceleração 3D; a cena tem testes próprios.
  await page.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:getContext.call(this,type,...args);
    };
  });
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Clipe de teste',category:'games'}]}));
  await page.goto('/#conteudo');
  const clips=page.getByRole('region',{name:'Melhores momentos.'});
  await clips.getByRole('searchbox',{name:'Buscar conteúdo'}).fill('Clipe de teste');
  await clips.getByRole('button',{name:'Games'}).click();
  await expect(clips.getByRole('heading',{name:'Clipe de teste'})).toBeVisible();
  await expect(clips.getByRole('link',{name:/Vídeos no YouTube/})).toBeVisible();
});
