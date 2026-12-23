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


test('posicao',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await comWebGL(page);
  await page.addInitScript(()=>{
    window.R=[];const t=()=>Math.round(performance.now());
    const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){const c=g.apply(this,a);if(/webgl/.test(a[0]))this.addEventListener('webglcontextlost',()=>R.push(t()+' CONTEXTO PERDIDO '+this.className));return c};
    const b=window.scrollBy;window.scrollBy=function(o){const y=scrollY;b.call(window,o);R.push(t()+' by '+JSON.stringify(o)+' '+y+' -> '+scrollY)};
    const s=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(o){const y=scrollY;s.call(this,o);R.push(t()+' siv '+(this.id||this.className)+' '+y+' -> '+scrollY)};
    const e0=Document.prototype.elementFromPoint;Document.prototype.elementFromPoint=function(x,y){const e=e0.call(this,x,y);R.push(t()+' ponto '+(e&&(e.id||e.className||e.tagName))+' y='+scrollY);return e};
    let u=-9;(function r(){if(Math.abs(scrollY-u)>1){R.push(t()+' y '+scrollY);u=scrollY}requestAnimationFrame(r)})();
    addEventListener('DOMContentLoaded',()=>{const ro=new ResizeObserver(l=>{for(const e of l)R.push(t()+' altura '+(e.target.id||e.target.className)+' '+e.target.getBoundingClientRect().height)});
      const olha=()=>document.querySelectorAll('main>*,#aovivo>*,#conteudo>*,#lifestyle .life-card,.creator-header,.creator-feed>*').forEach(e=>ro.observe(e));olha();setTimeout(olha,3000);setTimeout(olha,9000);
      new MutationObserver(()=>R.push(t()+' classe '+document.documentElement.className+' serra='+document.documentElement.hasAttribute('data-serra'))).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-serra']})});
  });
  await page.goto('/');await page.mouse.wheel(0,60);
  const raiz=page.locator('html'),tela=page.locator('canvas.quarto-tela');
  await expect(tela).toBeAttached({timeout:60000});
  for(const secao of ['#aovivo','#conteudo']){await page.locator(secao).evaluate(e=>e.scrollIntoView({behavior:'instant'}));await expect.poll(()=>cores(page),{timeout:40000}).toBeGreaterThan(12)}
  await page.locator('#lifestyle').evaluate(e=>e.scrollIntoView({behavior:'instant'}));await expect(page.locator('.life-gym')).toHaveClass(/agora/);
  await page.getByRole('button',{name:'Games e amigos'}).click();await expect(page.locator('.life-games')).toHaveClass(/agora/);
  await page.locator('#resenha').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
  await page.addStyleTag({content:'*{overflow-anchor:none!important}'});
  const topo=()=>page.locator('#resenha').evaluate(e=>Math.round(e.getBoundingClientRect().top)),antes=await topo();
  const tocar=async nome=>{const c=await page.getByRole('button',{name:nome}).boundingBox();await page.mouse.click(c.x+c.width/2,c.y+c.height/2)};
  const passos=[antes];
  for(let k=0;k<4;k++){
    await page.evaluate(k=>R.push('--- parar '+k),k);await tocar('Parar animação');await expect(raiz).not.toHaveClass(/quarto-filme/);await page.waitForTimeout(400);passos.push(await topo());
    await page.evaluate(k=>R.push('--- ligar '+k),k);await tocar('Ligar animação');await expect(raiz).toHaveClass(/quarto-filme/);await page.waitForTimeout(700);passos.push(await topo());
  }
  if(passos.some(v=>Math.abs(v-antes)>2)){const r=await page.evaluate(()=>R);throw Error('POSICAO '+passos.join(' ')+'\n'+r.slice(r.indexOf('--- parar 0')-14).join('\n'))}
});
