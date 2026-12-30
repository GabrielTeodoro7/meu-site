const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const {execFileSync}=require('node:child_process');

async function prepare(page,config={channels:{},nextLive:null,videos:[]}){
  const outside=[],modules=[];
  await page.setViewportSize({width:320,height:640});
  await page.route('https://**/*',route=>{outside.push(route.request().url());return route.abort()});
  await page.route('**/creator.json',route=>route.fulfill({json:config}));
  page.on('request',r=>{if(r.url().includes('studio-catalog.js'))modules.push(r.url())});
  await page.goto('/admin.html');
  await expect(page.locator('#cfg-download')).toBeEnabled();
  expect(modules).toEqual([]);
  await page.getByText('Preparar vídeo para o catálogo',{exact:true}).click();
  return {outside,modules,form:page.locator('#catalog-entry')};
}
async function fill(form,url='https://youtu.be/abc123DEF45?t=12'){
  await form.getByLabel('Título do vídeo').fill('Clipe de teste 🎮');
  await form.getByLabel('Link do vídeo').fill(url);
  await form.getByLabel('Categoria do vídeo').selectOption('games');
  await form.getByLabel('Data do vídeo').fill('2026-12-30');
  await form.getByLabel('Descrição do vídeo').fill('Uma resenha de teste.');
}
test('prepara uma entrada de vídeo separada sem mudar agenda, post ou canais',async({page},info)=>{
  const {outside,modules,form}=await prepare(page);
  await page.locator('#title').fill('Rascunho que deve continuar aqui');
  await page.locator('#cfg-live-title').fill('Agenda que não será alterada');
  await fill(form);
  const button=form.getByRole('button',{name:'Baixar entrada de vídeo'});
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  const pending=page.waitForEvent('download');
  await button.press('Enter');
  const downloaded=await pending;
  expect(downloaded.suggestedFilename()).toBe('gt-video.json');
  const entry=JSON.parse(await fs.readFile(await downloaded.path(),'utf8'));
  expect(entry).toEqual({title:'Clipe de teste 🎮',url:'https://youtu.be/abc123DEF45?t=12',category:'games',date:'2026-12-30',description:'Uma resenha de teste.'});
  // Verify against the real publisher's catalog validator, using a temporary fixture.
  const root=info.outputPath('catalog-fixture');
  await fs.mkdir(root,{recursive:true});
  await fs.writeFile(root+'/creator.json',JSON.stringify({channels:{},nextLive:null,videos:[entry]}));
  expect(execFileSync('python3',['.github/scripts/check_public_creator.py','--root',root],{encoding:'utf8'})).toContain('conferida');
  await expect(form.getByRole('status')).toContainText('Nada foi publicado');
  await expect(button).toBeFocused();
  await expect(page.locator('#title')).toHaveValue('Rascunho que deve continuar aqui');
  await expect(page.locator('#cfg-live-title')).toHaveValue('Agenda que não será alterada');
  expect(outside).toEqual([]);
  expect(modules).toHaveLength(1);
  // Feed consumes the exact downloaded entry (fixture only; no publication).
  const creator=await page.context().newPage();
  await creator.route('https://**/*',r=>r.abort());
  await creator.route('**/creator.json',r=>r.fulfill({json:{channels:{},nextLive:null,videos:[entry]}}));
  await creator.route('**/posts.json',r=>r.fulfill({json:[]}));
  await creator.goto('/#conteudo');
  await creator.getByRole('button',{name:'Games',exact:true}).press('Enter');
  const card=creator.locator('#creator-feed article');
  await expect(card.getByRole('heading',{name:entry.title})).toBeVisible();
  await expect(card).toContainText(entry.description);
  await expect(card.getByRole('button',{name:'Assistir',exact:true})).toBeVisible();
  await creator.close();
});

test('recusa link de plataforma incorreta e URL já presente no catálogo',async({page})=>{
  const {form,outside}=await prepare(page,{channels:{},nextLive:null,videos:[{title:'Já cadastrado',url:'https://www.youtube.com/watch?v=abc123DEF45'}]});
  let downloads=0;
  page.on('download',()=>downloads++);
  const button=form.getByRole('button',{name:'Baixar entrada de vídeo'});
  for(const [url,error] of [
    ['https://youtube.com.example.invalid/watch?v=abc123DEF45','link HTTPS'],
    ['https://youtu.be/abc123DEF45?t=12','já está no catálogo'],
  ]){
    await fill(form,url);
    await button.press('Enter');
    await expect(form.getByRole('status')).toContainText(error);
    await expect(form.getByLabel('Link do vídeo')).toBeFocused();
  }
  expect(downloads).toBe(0);
  expect(outside).toEqual([]);
});

test('falha ao carregar ferramenta mantém o formulário e oferece nova tentativa',async({page})=>{
  let attempts=0;
  await page.route('**/studio-catalog.js?*',route=>++attempts===1?route.fulfill({status:503}):route.continue());
  const {form}=await prepare(page);
  await fill(form);
  const button=form.getByRole('button',{name:'Baixar entrada de vídeo'});
  await button.press('Enter');
  await expect(form.getByRole('status')).toContainText('Tente novamente');
  await expect(form.getByLabel('Título do vídeo')).toHaveValue('Clipe de teste 🎮');
  await expect(button).toBeFocused();
  const pending=page.waitForEvent('download');
  await button.press('Enter');
  await pending;
  expect(attempts).toBe(2);
});

test('alterar os dados enquanto a ferramenta carrega não exporta uma versão antiga',async({page})=>{
  let release,requested=0;
  const gate=new Promise(resolve=>release=resolve);
  await page.route('**/studio-catalog.js?*',async route=>{
    requested++;
    await gate;
    return route.continue();
  });
  try{
    const {form}=await prepare(page);
    await fill(form);
    let downloads=0;
    page.on('download',()=>downloads++);
    const button=form.getByRole('button',{name:'Baixar entrada de vídeo'});
    await button.press('Enter');
    await expect.poll(()=>requested).toBe(1);
    await form.getByLabel('Título do vídeo').fill('Título atualizado');
    release();
    await expect(form.getByRole('status')).toContainText('Campos alterados');
    expect(downloads).toBe(0);
    const pending=page.waitForEvent('download');
    await button.press('Enter');
    const value=JSON.parse(await fs.readFile(await (await pending).path(),'utf8'));
    expect(value.title).toBe('Título atualizado');
    expect(requested).toBe(1);
  }finally{release()}
});
