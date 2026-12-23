const {test,expect:padrao}=require('@playwright/test');
// No CI cada quadro demora. Os prazos medem travamento, não velocidade.
const expect=padrao.configure({timeout:40000});

// O Chromium desenha o WebGL no processador, só para garantir que a cena monta, aparece e sai de campo.
test.use({launchOptions:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}});
test.setTimeout(300000);

async function comWebGL(page){
  const erros=[];
  page.on('pageerror',e=>erros.push(e.message));
  // O player da KICK entra sem câmera, microfone nem localização, e o Chrome registra isso como aviso.
  page.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load|permissions policy/i.test(m.text()))erros.push(m.text())});
  await page.route('https://player.kick.com/**',r=>r.abort());
  await page.addInitScript(()=>{
    const contexto=HTMLCanvasElement.prototype.getContext,parametro=WebGL2RenderingContext.prototype.getParameter;
    HTMLCanvasElement.prototype.getContext=function(tipo,opcoes){
      const gl=contexto.call(this,tipo,tipo==='webgl2'&&opcoes?{...opcoes,failIfMajorPerformanceCaveat:false}:opcoes);
      if(tipo==='webgl2')window.glDeTeste=gl;
      return gl;
    };
    WebGL2RenderingContext.prototype.getParameter=function(nome){return nome===0x9246||nome===this.RENDERER?'Placa de teste':parametro.call(this,nome)};
  });
  return erros;
}
const cores=async page=>{
  const png=(await page.screenshot({clip:{x:0,y:70,width:320,height:200}})).toString('base64');
  return page.evaluate(async src=>{
    const img=new Image();img.src='data:image/png;base64,'+src;await img.decode();
    const c=document.createElement('canvas');c.width=40;c.height=25;const x=c.getContext('2d');x.drawImage(img,0,0,40,25);
    const d=x.getImageData(0,0,40,25).data,s=new Set();
    for(let i=0;i<d.length;i+=4)s.add((d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4));
    return s.size;
  },png);
};

test('O quarto desenha em cada parada, para no botão e volta no mesmo ponto',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'no-preference'});
  const erros=await comWebGL(page);
  const fotos=[];page.on('request',r=>{if(/\/quarto\/.*\.webp/.test(r.url()))fotos.push(r.url())});
  await page.goto('/');
  await page.mouse.wheel(0,60);
  const raiz=page.locator('html'),tela=page.locator('canvas.quarto-tela');
  await expect(tela).toBeAttached({timeout:60000});
  await expect(raiz).toHaveClass(/quarto-filme/);
  await expect(tela).toHaveAttribute('aria-hidden','true');
  for(const secao of ['#aovivo','#conteudo','#fe','#resenha','.creator-arcade']){
    await page.locator(secao).evaluate(e=>e.scrollIntoView({behavior:'instant'}));
    await expect(tela).toBeVisible();
    await expect.poll(()=>cores(page),{timeout:40000}).toBeGreaterThan(12);
  }
  expect(fotos,'com a cena ligada, nenhuma foto é baixada').toEqual([]);
  await page.locator('#historia').evaluate(e=>e.scrollIntoView({behavior:'instant',block:'center'}));

  // As quatro atividades respondem à rolagem e ao toque.
  await page.locator('#lifestyle').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
  await expect(page.locator('.life-gym')).toHaveClass(/agora/);
  await page.getByRole('button',{name:'Games e amigos'}).click();
  await expect(page.locator('.life-games')).toHaveClass(/agora/);
  await expect(page.getByRole('button',{name:'Games e amigos'})).toHaveAttribute('aria-current','true');
  // A rolagem suave precisa terminar: com os quadros lentos do CI, o pedaço pendente se somaria ao próximo salto.
  const y=()=>page.evaluate(()=>scrollY);
  await expect.poll(async()=>{const antes=await y();await page.waitForTimeout(1200);return await y()-antes},{timeout:40000}).toBe(0);

  await page.locator('#resenha').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
  // Se a pessoa sair do lugar, a falha mostra a rolagem e a altura de cada bloco antes e agora.
  const retrato=()=>page.evaluate(()=>({topo:Math.round(document.querySelector('#resenha').getBoundingClientRect().top),y:Math.round(scrollY),blocos:[...document.querySelectorAll('main>*,#aovivo>*,#conteudo>*')].map(e=>(e.id||e.className)+' '+Math.round(e.getBoundingClientRect().height)).join(' | ')}));
  const antes=await retrato(),lugar=async()=>{const agora=await retrato();return Math.abs(agora.topo-antes.topo)<=2?'no lugar':{antes,agora}};
  // Clique pela coordenada: o click() do Playwright rola a página antes de tocar num cabeçalho fixo.
  const tocar=async nome=>{const c=await page.getByRole('button',{name:nome}).boundingBox();await page.mouse.click(c.x+c.width/2,c.y+c.height/2)};
  // O Safari não segura a rolagem sozinho quando a altura muda acima da tela.
  await page.addStyleTag({content:'*{overflow-anchor:none!important}'});
  await tocar('Parar animação');
  await expect(raiz).not.toHaveClass(/quarto-filme/);
  await expect(tela).toBeHidden();
  await expect.poll(lugar,{timeout:40000}).toBe('no lugar');
  await expect.poll(()=>fotos.some(u=>/noite-p\.webp/.test(u)),{timeout:40000}).toBe(true);
  await tocar('Ligar animação');
  await expect(raiz).toHaveClass(/quarto-filme/);
  await expect(tela).toBeVisible();
  await expect.poll(lugar,{timeout:40000}).toBe('no lugar');

  // Se a placa de vídeo cair, a página volta para as fotos.
  await page.evaluate(()=>window.glDeTeste.getExtension('WEBGL_lose_context').loseContext());
  await expect(tela).toBeAttached({timeout:60000});
  await page.evaluate(()=>window.glDeTeste.getExtension('WEBGL_lose_context').loseContext());
  await expect(raiz).not.toHaveClass(/quarto-filme/);
  await expect(page.locator('#resenha h2')).toBeVisible();
  expect(erros).toEqual([]);
});
