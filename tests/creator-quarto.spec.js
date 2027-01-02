const {test,expect}=require('@playwright/test');

// O CI não tem placa de vídeo, então aqui as seções aparecem com as fotos da cena.
const preparar=async page=>{
  const pedidos=[],erros=[];
  page.on('request',r=>pedidos.push(new URL(r.url()).pathname));
  page.on('pageerror',e=>erros.push(e.message));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.route('https://player.kick.com/**',r=>r.abort());
  return {pedidos,erros};
};
// O que só serve para a cena em 3D.
const daCena=u=>/\/assets\/filme\/(?!placa)|quarto-luz/.test(u);

for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
  test(`As seções do Creator mudam para o quarto do TH a ${width}`,async({page})=>{
    await page.setViewportSize({width,height});
    const {pedidos,erros}=await preparar(page);
    await page.goto('/',{waitUntil:'networkidle'});
    const raiz=page.locator('html');
    await expect(raiz).toHaveClass(/quarto/);
    await expect(raiz).not.toHaveClass(/quarto-filme/);
    const emPe=width<=height;
    for(const [secao,foto] of [['#aovivo','live'],['#conteudo','videos'],['#fe','fe'],['#resenha','noite'],['#redes','tchau'],['.creator-arcade','fliper']]){
      await page.locator(secao).evaluate(e=>e.scrollIntoView({behavior:'instant'}));
      const img=page.locator(secao+'>.cena img');
      await expect.poll(()=>img.evaluate(e=>e.complete&&e.naturalWidth>0&&e.currentSrc)).toContain(`/quarto/${foto}${emPe?'-p':''}.webp`);
      await expect(img).toHaveAttribute('alt',/TH/);
      const titulo=page.locator(secao+' h2').first();
      expect(await titulo.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+1}),secao).toBe(true);
    }
    await page.locator('#lifestyle').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
    await expect.poll(()=>page.locator('.life-card .cena img').evaluateAll(l=>l.filter(e=>e.complete&&e.naturalWidth).length)).toBe(4);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(pedidos.filter(daCena),'sem placa de vídeo, a cena não é baixada').toEqual([]);
    expect(erros).toEqual([]);
  });
}

test('Com economia de dados no aparelho, as seções também têm foto',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}));
  await preparar(page);
  await page.goto('/');
  await page.mouse.wheel(0,60);
  await expect(page.locator('html')).toHaveClass(/quarto/);
  await page.locator('#fe').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
  await expect.poll(()=>page.locator('#fe>.cena img').evaluate(e=>e.complete&&e.naturalWidth)).toBeGreaterThan(0);
});

test('O botão do topo para a animação, guarda a escolha e vale no modo Pro',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const {erros}=await preparar(page);
  await page.goto('/');
  const raiz=page.locator('html'),parar=page.getByRole('button',{name:'Parar animação'}),ligar=page.getByRole('button',{name:'Ligar animação'});
  await expect(raiz).toHaveAttribute('data-serra','');
  const caixa=await parar.boundingBox();
  expect(Math.min(caixa.width,caixa.height)).toBeGreaterThanOrEqual(44);
  // O nome aparece escrito também no celular, inteiro dentro do botão.
  for(const largura of [320,360,390,768]){
    await page.setViewportSize({width:largura,height:844});
    expect(await parar.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);const t=r.getBoundingClientRect(),b=e.getBoundingClientRect();return parseFloat(getComputedStyle(e).fontSize)>=10&&t.width>30&&t.left>=b.left&&t.right<=b.right&&t.top>=b.top&&t.bottom<=b.bottom}),'texto do botão a '+largura).toBe(true);
  }
  await page.setViewportSize({width:390,height:844});
  await parar.click();
  await expect(ligar).toBeFocused();
  await expect(raiz).not.toHaveAttribute('data-serra');
  await expect(page.locator('#gt-motion-pref')).not.toBeChecked();
  await page.goto('/pro.html');
  await expect(ligar).toBeVisible();
  await page.goto('/');
  await ligar.click();
  await expect(raiz).toHaveAttribute('data-serra','');
  await expect(page.locator('#gt-motion-pref')).toBeChecked();
  await page.goto('/pro.html');
  await expect(parar).toBeVisible();
  expect(erros).toEqual([]);
});

for(const caminho of ['botão','preferências']){
  test('Parar e ligar mantém o ponto de leitura sem placa de vídeo, pelo caminho: '+caminho,async({page})=>{
    await page.setViewportSize({width:600,height:900});
    await preparar(page);
    await page.goto('/#fe');
    await expect(page.locator('html')).toHaveClass(/quarto/);
    await expect(page.locator('#fe>.cena img')).toHaveAttribute('src',/fe\.webp/);
    // O Safari não segura a rolagem sozinho quando a altura muda acima da tela.
    await page.addStyleTag({content:'*{overflow-anchor:none!important}'});
    const topo=()=>page.locator('#fe').evaluate(e=>Math.round(e.getBoundingClientRect().top));
    await expect.poll(async()=>{const y=await topo();await page.waitForTimeout(150);return Math.abs(y)<120&&y===await topo()},{timeout:15000}).toBe(true);
    const antes=await topo();
    // Clique pela coordenada: o click() do Playwright rola a página antes de tocar num cabeçalho fixo.
    const trocar=async nome=>{
      if(caminho==='botão'){const c=await page.getByRole('button',{name:nome}).boundingBox();await page.mouse.click(c.x+c.width/2,c.y+c.height/2)}
      else await page.evaluate(()=>{const d=document.getElementById('gt-prefs');d.showModal();document.getElementById('gt-motion-pref').click();d.close()});
      await expect(page.locator('#anima')).not.toHaveText(nome);
    };
    await trocar('Parar animação');
    await expect.poll(async()=>Math.abs(await topo()-antes)).toBeLessThanOrEqual(2);
    await trocar('Ligar animação');
    await expect.poll(async()=>Math.abs(await topo()-antes)).toBeLessThanOrEqual(2);
  });
}

test('O recorte da seção em um link direto não altera o ponto de leitura',async({page})=>{
  await page.setViewportSize({width:600,height:900});
  await preparar(page);
  await page.route('**/quarto/oi-p.webp',async r=>{
    await new Promise(resolve=>setTimeout(resolve,1500));
    await r.continue();
  });
  // A foto pode terminar depois do recorte. Pause só o relógio da animação
  // neste teste para medir duas posições reais, sem depender da duração da rede.
  await page.route('**/assets/serra/scene.css?*',async r=>{
    const response=await r.fetch();
    const css=await response.text();
    await r.fulfill({response,body:css+'\n#fe{animation-play-state:paused!important}'});
  });
  await page.goto('/#fe');
  const secao=page.locator('#fe');
  const posicoes=await secao.evaluate(e=>{
    const a=e.getAnimations().find(x=>x.animationName==='recorte');
    if(!a)return null;
    a.pause();
    a.currentTime=0;
    const antes=e.getBoundingClientRect().top,recorteInicial=getComputedStyle(e).clipPath;
    a.currentTime=300;
    return {delta:Math.abs(e.getBoundingClientRect().top-antes),recorteInicial,recorte:getComputedStyle(e).clipPath};
  });
  expect(posicoes).not.toBeNull();
  expect(posicoes.recorteInicial).toMatch(/^inset/);
  expect(posicoes.recorte).toMatch(/^inset/);
  expect(posicoes.recorte).not.toBe(posicoes.recorteInicial);
  expect(posicoes.delta).toBeLessThanOrEqual(2);
});

test('Quem pede menos movimento no aparelho começa parado e pode ligar',async({page})=>{
  await preparar(page);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const raiz=page.locator('html');
  await expect(raiz).not.toHaveAttribute('data-serra');
  await page.getByRole('button',{name:'Ligar animação'}).click();
  await expect(raiz).toHaveAttribute('data-serra','');
  await page.reload();
  await expect(raiz).toHaveAttribute('data-serra','');
  await page.getByRole('button',{name:'Parar animação'}).click();
  await expect(raiz).not.toHaveAttribute('data-serra');
});

test('Com a animação parada, mexer o mouse já chama as fotos; mudar o tamanho da janela, não',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  const {pedidos}=await preparar(page);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/',{waitUntil:'networkidle'});
  expect(pedidos.filter(u=>/palco\.js|quarto\.css/.test(u))).toEqual([]);
  await page.setViewportSize({width:1100,height:760});
  await page.waitForTimeout(600);
  await expect(page.locator('html')).not.toHaveClass(/quarto/);
  await page.mouse.move(300,300);await page.mouse.move(340,320);
  await expect(page.locator('html')).toHaveClass(/quarto/);
});

test('Um link do topo chega à seção certa mesmo com o quarto ainda carregando',async({page})=>{
  await page.setViewportSize({width:1366,height:768});
  await preparar(page);
  await page.route('**/quarto.css*',async r=>{await new Promise(f=>setTimeout(f,350));await r.continue()});
  await page.goto('/');
  await page.locator('#creator-nav').getByRole('link',{name:'Resenha'}).click();
  await expect(page.locator('html')).toHaveClass(/quarto/);
  await expect.poll(()=>page.locator('#resenha').evaluate(e=>Math.abs(e.getBoundingClientRect().top))).toBeLessThan(120);
});

for(const [pref,estado] of [['off','parada'],['','ligada']]){
  test('Um link direto segura a seção quando as publicações chegam depois, com a animação '+estado,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await preparar(page);
    if(pref)await page.addInitScript(v=>localStorage.setItem('gt-motion-pref',v),pref);
    // Segura a resposta no teste, inclusive se o quarto já tiver montado antes do DOMContentLoaded.
    let liberar;
    const publicacoes=new Promise(resolve=>liberar=resolve);
    await page.route('**/posts.json',async route=>{
      await publicacoes;
      return route.fulfill({json:[
        {title:'Uma publicação atrasada',category:'resenha',text:'Conteúdo sintético da verificação.'},
        {title:'Outra publicação atrasada',category:'resenha',text:'Conteúdo sintético da verificação.'}
      ]});
    });
    try{
      await page.goto('/#fe');
      await expect(page.locator('html')).toHaveClass(/quarto/, {timeout:15000});
      const cartao=page.locator('#creator-feed').getByRole('heading',{name:'Uma publicação atrasada'});
      await expect(cartao).toHaveCount(0);
      liberar();
      await expect(cartao).toBeVisible();
      const topo=()=>page.locator('#fe').evaluate(e=>Math.round(e.getBoundingClientRect().top));
      await expect.poll(async()=>{const y=await topo();await page.waitForTimeout(700);return y===await topo()&&y>40&&y<110},{timeout:15000}).toBe(true);
      await expect(page.locator('#fe')).toHaveCSS('outline-style','none');
      // No primeiro gesto a página é da pessoa: nada a puxa de volta.
      await page.mouse.wheel(0,500);
      await page.waitForTimeout(900);
      const livre=await topo();
      expect(livre).toBeLessThan(-200);
      await page.locator('#conteudo').evaluate(e=>{e.style.paddingBottom='400px'});
      await page.waitForTimeout(500);
      expect(await page.evaluate(()=>Math.round(document.querySelector('#fe').getBoundingClientRect().top))).not.toBe(72);
    }finally{liberar();}
  });
}

test('As datas da Resenha saem por extenso e o resumo termina numa palavra inteira',async({page})=>{
  await page.route('**/posts.json',r=>r.fulfill({json:[{date:'2026-12-08',title:'Teste',text:'palavra '.repeat(60)}]}));
  await page.goto('/');
  await expect(page.locator('#creator-posts time')).toHaveText('8 de dezembro de 2026');
  await expect(page.locator('#creator-posts time')).toHaveAttribute('datetime','2026-12-08');
  await expect(page.locator('#creator-feed .card p.muted')).toHaveText(/palavra…$/);
});

for(const [mudanca,crescer] of [
  ['uma seção acima cresce',(e,n)=>{e.style.minHeight=(e.offsetHeight+n)+'px'}],
  ['a margem acima cresce',(e,n)=>{e.style.marginBottom=(parseFloat(getComputedStyle(e).marginBottom)+n)+'px'}]
]){
  test('Mantém a leitura quando '+mudanca+' logo após ligar a animação',async({page})=>{
    await page.setViewportSize({width:600,height:900});
    await preparar(page);
    await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
    await page.goto('/#fe');
    await expect(page.locator('#fe>.cena img')).toHaveAttribute('src',/fe\.webp/);
    await page.addStyleTag({content:'*{overflow-anchor:none!important}'});
    const secao=page.locator('#fe');
    await expect(page.locator('#creator-feed .card')).toBeVisible();
    const topo=()=>secao.evaluate(e=>Math.round(e.getBoundingClientRect().top));
    await expect.poll(async()=>{const y=await topo();await page.waitForTimeout(320);return Math.abs(y)<120&&y===await topo()},{timeout:15000}).toBe(true);
    const antes=await topo();
    const c=await page.getByRole('button',{name:'Ligar animação'}).boundingBox();
    await page.mouse.click(c.x+c.width/2,c.y+c.height/2);
    await expect(page.getByRole('button',{name:'Parar animação'})).toBeVisible();
    await page.waitForTimeout(150);
    const anterior=page.locator('#conteudo');
    await anterior.evaluate(crescer,160);
    await page.waitForTimeout(100);
    await expect.poll(async()=>Math.abs(await topo()-antes)).toBeLessThanOrEqual(2);
    await page.mouse.wheel(0,500);
    await expect.poll(topo).toBeLessThan(-200);
    const livre=await topo();
    await anterior.evaluate(crescer,150);
    await expect.poll(async()=>await topo()-livre).toBeGreaterThan(50);
  });
}

for(const arquivo of ['palco.js','quarto.css']){
  test('Um gesto no celular não volta ao link quando '+arquivo+' termina de carregar',async({browser})=>{
    const contexto=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    let liberar,chegou;
    const espera=new Promise(r=>liberar=r),pedido=new Promise(r=>chegou=r);
    try{
      const page=await contexto.newPage();
      await page.route('https://player.kick.com/**',r=>r.abort());
      // Uma foto nova pode mudar a altura da seção. Conte apenas novos saltos ao link.
      await page.addInitScript(()=>{
        const nativo=Element.prototype.scrollIntoView;
        window.saltosFe=0;
        Element.prototype.scrollIntoView=function(...args){
          if(this.id==='fe')window.saltosFe++;
          return nativo.apply(this,args);
        };
      });
      await page.route('**/'+arquivo+'?*',async r=>{chegou();await espera;await r.continue()});
      await page.goto('/');
      await page.locator('.pontos a[href="#fe"]').tap();
      await expect(page).toHaveURL(/#fe$/);
      await pedido;
      const topo=()=>page.locator('#fe').evaluate(e=>Math.round(e.getBoundingClientRect().top));
      await expect.poll(async()=>Math.abs(await topo())).toBeLessThan(230);
      const toque=await contexto.newCDPSession(page);
      await toque.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:165,y:740}]});
      for(let y=700;y>=220;y-=40){
        await toque.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:165,y}]});
      }
      // Encerre o gesto sem inércia que poderia mudar o conteúdo no meio da tela.
      await page.waitForTimeout(160);
      await toque.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await expect.poll(topo).toBeLessThan(-230);
      const saltos=await page.evaluate(()=>window.saltosFe);
      liberar();
      await expect(page.locator('html')).toHaveClass(/quarto/);
      expect(await page.evaluate(()=>window.saltosFe)).toBe(saltos);
    }finally{liberar();await contexto.close();}
  });
}

for(const width of [320,390,701,768,1024,1280])test('legenda da cruz não fica atrás do cabeçalho em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const link=page.locator('.pontos a[href="#fe"]');
  await link.focus();
  for(const scale of ['100%','200%']){
    await page.addStyleTag({content:'html{font-size:'+scale+'!important}'});
    await expect(link).toBeFocused();
    const label=link.locator('span');
    await expect(label).toHaveCSS('opacity','1');
    expect(await label.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.top>=Math.max(el.closest('.pontos').getBoundingClientRect().top,document.querySelector('.creator-header').getBoundingClientRect().bottom)&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
    })).toBe(true);
  }
});
