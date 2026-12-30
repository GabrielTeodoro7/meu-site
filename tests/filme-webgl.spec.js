const {test,expect}=require('@playwright/test');

// O CI não tem placa de vídeo. Aqui o Chromium desenha o WebGL no processador, só para
// garantir que os shaders compilam, que a cena aparece e que a página sobrevive sem ela.
test.use({launchOptions:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}});
// No servidor do CI, montar uma cena já passou de 25 segundos. Os limites medem travamento, não velocidade.
test.setTimeout(300000);

async function comWebGL(page){
  const erros=[];
  page.on('pageerror',e=>erros.push(e.message));
  page.on('console',m=>{if(m.type()==='error')erros.push(m.text())});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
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
// Quantas cores diferentes aparecem na tela: um quadro vazio ou quebrado tem quase nenhuma.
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

test('A abertura e o freio desenham em WebGL sem erro e dentro do peso previsto',async({page,baseURL})=>{
  await page.setViewportSize({width:320,height:568});
  const erros=await comWebGL(page);
  await page.goto('/pro.html');
  const raiz=page.locator('html');
  await expect(raiz).toHaveClass(/filme/,{timeout:40000});
  await expect(page.locator('canvas.filme-tela')).toHaveAttribute('aria-hidden','true');
  // Os contatos ficam prontos durante a abertura, sem esperar a cena terminar.
  await expect(page.locator('.hero').getByRole('link',{name:'LinkedIn'})).toBeInViewport({ratio:1});
  await expect(page.locator('.hero .cv-link')).toBeInViewport({ratio:1});
  await expect.poll(()=>cores(page),{timeout:60000}).toBeGreaterThan(12);
  const bytes=await page.evaluate(origem=>Object.values(Object.fromEntries([...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
    .filter(e=>e.name.startsWith(origem)).map(e=>[e.name,e.decodedBodySize]))).reduce((a,b)=>a+b,0),new URL(baseURL).origin);
  expect(bytes,'primeira visita com a cena 3D, sem compressão').toBeLessThanOrEqual(224*1024);
  await page.locator('.launch').evaluate(el=>scrollBy({top:el.getBoundingClientRect().top+(el.offsetHeight-innerHeight)*.5,behavior:'instant'}));
  await expect(raiz).toHaveClass(/freio/,{timeout:40000});
  await expect(page.locator('.launch .illustration')).toHaveCSS('visibility','hidden');
  await expect.poll(()=>cores(page),{timeout:60000}).toBeGreaterThan(12);
  expect(await page.evaluate(()=>window.glDeTeste.getError())).toBe(0);
  expect(erros).toEqual([]);
});

test('A cidade, o caderno e a mesa aparecem na ordem da rolagem e voltam com ela',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  const erros=await comWebGL(page);
  await page.goto('/pro.html');
  const raiz=page.locator('html');
  await expect(raiz).toHaveClass(/filme/,{timeout:40000});
  await page.evaluate(()=>scrollTo({top:innerHeight,behavior:'instant'}));
  // A cena 3D só troca de lugar com a ilustração quando está pronta.
  await expect(raiz).toHaveClass(/mundo/,{timeout:60000});
  const ir=(capitulo,f)=>page.locator(capitulo).evaluate((el,f)=>{const r=el.getBoundingClientRect();scrollBy({top:r.top+f*(r.height-innerHeight),behavior:'instant'})},f);
  // Legendas de cada parada da rua, na ordem em que aparecem ao rolar.
  const paradas=async passos=>{
    const vistas=[];
    for(const f of passos){
      await ir('.pede',f);
      const i=await page.evaluate(async()=>{
        for(let k=0;k<2;k++)await new Promise(requestAnimationFrame);
        return [...document.querySelectorAll('.aparelho p')].findIndex(p=>Number(getComputedStyle(p).opacity)>.9);
      });
      if(i>=0&&vistas.at(-1)!==i)vistas.push(i);
    }
    return vistas;
  };
  const descida=Array.from({length:21},(_,i)=>.24+i*.021);
  expect(await paradas(descida)).toEqual([0,1,2]);
  await ir('.pede',.42);
  await expect.poll(()=>cores(page),{timeout:60000}).toBeGreaterThan(12);
  expect(await paradas(descida.reverse())).toEqual([2,1,0]);
  await ir('.aprimore',.45);
  await expect.poll(()=>cores(page),{timeout:60000}).toBeGreaterThan(12);
  // No fim do capítulo do jogo, a arte encolhe até caber no monitor da mesa.
  await ir('.heist',.99);
  await expect(page.locator('.mesa')).toHaveCSS('visibility','visible');
  await expect.poll(()=>page.locator('.mesa figcaption').evaluate(el=>Number(getComputedStyle(el).opacity))).toBeGreaterThan(.9);
  await ir('.heist',.3);
  await expect(page.locator('.mesa')).toHaveCSS('visibility','hidden');
  expect(await page.evaluate(()=>window.glDeTeste.getError())).toBe(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  expect(erros).toEqual([]);
});

test('O boneco senta no nome e a estrada da Trajetória leva até o contato',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  const erros=await comWebGL(page),pedidos=[];
  page.on('request',r=>pedidos.push(new URL(r.url()).pathname));
  await page.goto('/pro.html');
  const raiz=page.locator('html'),boneco=page.locator('.hero').getByRole('link',{name:'Vamos conversar?'});
  await expect(boneco).toHaveClass(/fala/,{timeout:60000});
  await expect(boneco.locator('canvas')).toHaveAttribute('aria-hidden','true');
  await expect(boneco.locator('span')).toBeInViewport({ratio:1});
  // Com o boneco vivo, a foto dele não é baixada. A estrada só chega perto do fim.
  expect(pedidos.filter(p=>/mini-gabriel|estrada/.test(p))).toEqual([]);
  // O balão leva direto ao contato, e as portas abrem sozinhas até o retrato.
  await boneco.locator('span').click();
  await expect(page).toHaveURL(/#contato$/);
  await expect(page.locator('#contato h2')).toBeInViewport();
  await expect.poll(()=>page.locator('#contato').evaluate(el=>el.style.getPropertyValue('--apoio')),{timeout:60000}).toBe('0.000');
  await page.evaluate(()=>scrollTo({top:innerHeight*1.5,behavior:'instant'}));
  await expect(raiz).toHaveClass(/mundo/,{timeout:90000});
  await page.locator('.heist').evaluate(el=>scrollBy({top:el.getBoundingClientRect().top,behavior:'instant'}));
  await expect(raiz).toHaveClass(/estrada/,{timeout:90000});
  const trajetoria=page.locator('#panel-conquistas'),marcos=trajetoria.locator('.marcos>div');
  const ir=f=>trajetoria.evaluate((el,f)=>{const r=el.getBoundingClientRect();scrollBy({top:r.top+f*(r.height-innerHeight),behavior:'instant'})},f);
  const opacidade=i=>marcos.nth(i).evaluate(el=>Number(getComputedStyle(el).opacity));
  await ir(.25);
  await expect.poll(()=>opacidade(0),{timeout:60000}).toBeGreaterThan(.9);
  expect(await opacidade(1)).toBeLessThan(.1);
  await expect.poll(()=>cores(page),{timeout:60000}).toBeGreaterThan(12);
  await ir(.66);
  await expect.poll(()=>opacidade(1),{timeout:60000}).toBeGreaterThan(.9);
  await ir(1);
  await page.locator('#contato').evaluate(el=>el.scrollIntoView({block:'end',behavior:'instant'}));
  await expect(page.locator('#contato').getByRole('link',{name:'LinkedIn'})).toBeInViewport();
  expect(await page.evaluate(()=>window.glDeTeste.getError())).toBe(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  expect(erros).toEqual([]);
});

test('Perder o contexto de vídeo devolve a capa em CSS com retrato e nome',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await comWebGL(page);
  await page.goto('/pro.html');
  await expect(page.locator('html')).toHaveClass(/filme/,{timeout:40000});
  await page.evaluate(()=>window.glDeTeste.getExtension('WEBGL_lose_context').loseContext());
  await expect(page.locator('html')).not.toHaveClass(/filme/);
  await expect(page.locator('canvas.filme-tela')).toHaveCount(0);
  await expect(page.locator('.pro-signature img')).toBeVisible();
  await expect(page.locator('h1 span').first()).toHaveCSS('color','rgb(35, 39, 46)');
});

test('Sem placa de vídeo o retrato fica no lugar e não baixa o corredor',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  const pedidos=[];
  page.on('request',r=>pedidos.push(new URL(r.url()).pathname));
  await page.goto('/pro.html',{waitUntil:'networkidle'});
  await expect(page.locator('html')).not.toHaveClass(/filme/);
  expect(pedidos.filter(p=>/corredor\.js|telas\.webp|relevo\.webp|freio\.js/.test(p))).toEqual([]);
  await expect(page.locator('.portas')).toHaveCount(0,{timeout:6000});
  await expect(page.locator('.pro-signature img')).toBeVisible();
  await expect(page.locator('h1')).toBeInViewport({ratio:1});
});

test('Pro cancela texturas penduradas sem ativar a cena depois de continuar lendo',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await comWebGL(page);
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  const requested=page.waitForRequest('**/assets/serra/telas.webp');
  await page.route('**/assets/serra/telas.webp',async route=>{
    await gate;
    await route.continue().catch(()=>{});
  });
  try{
    await page.goto('/pro.html',{waitUntil:'domcontentloaded'});
    await requested;
    const cancelado=page.waitForEvent('requestfailed',{predicate:r=>r.url().endsWith('/assets/serra/telas.webp'),timeout:15000});
    await expect(page.locator('.pro-signature img')).toBeVisible();
    await page.locator('#panel-projetos').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
    await expect(page.locator('#projetos')).toBeInViewport();
    await cancelado;
    await expect(page.locator('html')).not.toHaveClass(/\bfilme\b/);
    release();
    await page.waitForTimeout(1200);
    await expect(page.locator('canvas.filme-tela')).toHaveCount(0);
    await expect(page.locator('#projetos')).toBeInViewport();
  }finally{release()}
});
