const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');

const initial={channels:{tiktok:'https://www.tiktok.com/@atual'},nextLive:null,videos:[]};
const nextChannel='https://www.tiktok.com/@alterado';
async function setUp(page,remote,allowDialogs=()=>true){
  const writes=[];
  page.on('dialog',dialog=>allowDialogs(dialog.message())?dialog.accept():dialog.dismiss());
  await page.route('https://api.github.com/**',async route=>{
    const req=route.request(), url=new URL(req.url());
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{
      'access-control-allow-origin':'*','access-control-allow-methods':'GET,PUT,OPTIONS',
      'access-control-allow-headers':'authorization,content-type'
    }});
    const headers={'access-control-allow-origin':'*'};
    if(url.pathname==='/user')return route.fulfill({headers,json:{id:237246274,login:'GabrielTeodoro7'}});
    if(!url.pathname.endsWith('/contents/creator.json'))return route.abort();
    if(req.method()==='GET')return route.fulfill({headers,json:{sha:'revision-from-mock',content:Buffer.from(JSON.stringify(remote)).toString('base64')}});
    writes.push(req.postDataJSON());
    return route.fulfill({headers,json:{content:{sha:'mock-next'}}});
  });
  await page.route(url=>url.hostname==='127.0.0.1'&&url.pathname==='/creator.json',route=>route.fulfill({json:initial}));
  await page.goto('/admin.html');
  await page.locator('#cfg-tiktok').fill(nextChannel);
  await page.locator('#title').fill('Rascunho da Resenha de teste');
  await page.locator('#config-direct summary').click();
  await page.locator('#cfg-token').fill('github_pat_exclusivo_para_o_teste_simulado');
  await page.locator('#cfg-save').click();
  return writes;
}

test('Studio refuses to overwrite channels or schedule changed since configuration was opened',async({page})=>{
  const writes=await setUp(page,{...initial,nextLive:{date:'2026-12-16T22:00:00.000Z',title:'Outro editor'}});
  await expect(page.locator('#cfg-status')).toContainText('mudaram no GitHub',{timeout:2300});
  expect(writes).toHaveLength(0);
  await expect(page.locator('#cfg-tiktok')).toHaveValue(nextChannel);
  await expect(page.locator('#title')).toHaveValue('Rascunho da Resenha de teste');
  await expect(page.locator('#cfg-token')).toHaveValue('');
  await expect(page.locator('#cfg-download')).toBeEnabled();
});

test('Studio preserves unrelated videos added after the config opened',async({page})=>{
  const video={title:'Vídeo de teste',url:'https://youtu.be/abc123DEF45'};
  const writes=await setUp(page,{...initial,videos:[video]});
  await expect(page.locator('#cfg-status')).toContainText('Configuração salva.');
  expect(writes).toHaveLength(1);
  expect(writes[0].sha).toBe('revision-from-mock');
  const data=JSON.parse(Buffer.from(writes[0].content,'base64').toString('utf8'));
  expect(data.videos).toEqual([video]);
  expect(data.channels.tiktok).toBe(nextChannel);
});

test('Studio can keep the local draft, export it, then explicitly load the other version',async({page})=>{
  const video={title:'Vídeo concorrente de teste',url:'https://youtu.be/abc123DEF45'};
  let allowReload=false;
  const writes=await setUp(page,{...initial,channels:{tiktok:'https://www.tiktok.com/@publicado'},videos:[video]},
    message=>!message.startsWith('Trocar os campos')||allowReload);
  const reload=page.getByRole('button',{name:'Carregar versão encontrada no GitHub'});
  await expect(reload).toBeFocused();
  await expect(page.locator('#cfg-save')).toBeDisabled();
  await reload.press('Enter');
  await expect(page.locator('#cfg-tiktok')).toHaveValue(nextChannel);
  const download=page.waitForEvent('download');
  await page.locator('#cfg-download').click();
  const data=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
  expect(data.videos).toEqual([video]);
  expect(data.channels.tiktok).toBe(nextChannel);
  allowReload=true;
  await reload.press('Enter');
  await expect(reload).toBeHidden();
  await expect(page.locator('#cfg-tiktok')).toHaveValue('https://www.tiktok.com/@publicado');
  await expect(page.locator('#cfg-kick')).toBeFocused();
  await expect(page.locator('#cfg-save')).toBeEnabled();
  await expect(page.locator('#title')).toHaveValue('Rascunho da Resenha de teste');
  expect(writes).toHaveLength(0);
});
