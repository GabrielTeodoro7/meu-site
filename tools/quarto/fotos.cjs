// Desenha as fotos da versão sem animação (assets/serra/quarto/) a partir da própria cena, no dobro do tamanho.
// Uso, com o Playwright instalado: node tools/quarto/fotos.cjs
const {chromium}=require('@playwright/test'),{mkdirSync,writeFileSync}=require('node:fs'),{join}=require('node:path');
const raiz=join(__dirname,'../..'),saida=join(raiz,'assets/serra/quarto'),L=[2880,1620],P=[1440,2656];
// Instante de cada foto. Nas quatro atividades, também o começo do corte em pé.
const cenas={live:5.9,videos:2.2,fe:2.2,noite:2.2,tchau:2.2,fliper:2.2},treino={peso:[1,.08],soco:[1.2,.10],jogo:[2.2,.075],bola:[.95,.05]};
(async()=>{
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();
  p.on('pageerror',e=>{throw e});
  await p.route('http://quarto.local/**',r=>r.fulfill({path:join(raiz,new URL(r.request().url()).pathname)}));
  await p.goto('http://quarto.local/tools/quarto/cena.html');await p.waitForFunction(()=>window.pronto,null,{timeout:120000});
  mkdirSync(saida,{recursive:true});
  const tira=async(nome,...a)=>{const u=await p.evaluate(a=>foto(...a),a),d=Buffer.from(u.split(',')[1],'base64');writeFileSync(join(saida,nome+'.webp'),d);console.log(nome,Math.round(d.length/102.4)/10,'KB')};
  // Abertura: a cena ao vivo começa no mesmo quadro, por isso t é zero. Em pé, a proporção é a da capa do celular.
  await tira('oi',...L,{de:'oi',lado:.30,moldura:{k:1}},[0,0,...L],[1600,900],.8);
  await tira('oi-p',2160,1762,{de:'oi',moldura:{alta:true,k:1}},[0,0,2160,1762],[1080,881],.76);
  for(const [de,t] of Object.entries(cenas)){
    await tira(de,...L,{de,t,lado:.30,sobe:.02},[0,0,...L],[1600,900],.8);
    await tira(de+'-p',...P,{de,t,sobe:.36},[0,0,P[0],1646],[800,914],.78);
  }
  for(const [de,[t,y]] of Object.entries(treino))await tira(de,...P,{de,t,sobe:.36},[0,P[1]*y,P[0],1800],[640,800],.8);
  await b.close();
})();
