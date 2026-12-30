const {test,expect}=require('@playwright/test');
const {readFile}=require('node:fs/promises');
const original={title:'Resenha de teste',date:'2026-01-10',text:'Texto antigo da Resenha.',category:'resenha',url:''};
const other={title:'Outra publicação',date:'2026-11-05',text:'Edição de outra pessoa.',category:'resenha',url:''};
const repo='/repos/GabrielTeodoro7/meu-site';
async function editAgainst(page,published){
  const writes=[];
  await page.route('**/posts.json',r=>r.fulfill({json:[original]}));
  await page.route('https://api.github.com/**',route=>{
    const {pathname}=new URL(route.request().url());
    const method=route.request().method();
    if(method==='OPTIONS')return route.fulfill({headers:{
      'access-control-allow-origin':'*',
      'access-control-allow-headers':'authorization,content-type',
      'access-control-allow-methods':'GET,POST,PATCH,OPTIONS'
    }});
    const respond=json=>route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
    if(method!=='GET')writes.push([method,pathname,route.request().postDataJSON()]);
    if(pathname==='/user')return respond({id:237246274,login:'GabrielTeodoro7'});
    if(pathname===repo+'/git/ref/heads/main')return respond({object:{sha:'test-head'}});
    if(pathname===repo+'/git/commits/test-head')return respond({tree:{sha:'test-tree'}});
    if(pathname===repo+'/contents/posts.json')return respond({content:Buffer.from(JSON.stringify(published)).toString('base64')});
    if(pathname===repo+'/git/trees')return respond({sha:'new-tree'});
    if(pathname===repo+'/git/commits')return respond({sha:'new-commit'});
    if(pathname===repo+'/git/refs/heads/main')return respond({object:{sha:'new-commit'}});
    return route.abort();
  });
  await page.goto('/admin.html');
  await page.getByRole('button',{name:'Editar',exact:true}).click();
  await page.locator('#text').fill('Minha nova versão em rascunho.');
  await page.locator('#post-form button[type=submit]').click();
  await page.locator('#post-direct summary').click();
  await page.locator('#token').fill('github_pat_mock_only');
  page.once('dialog',d=>d.accept());
  await page.locator('#publish').click();
  return writes;
}

test('Studio keeps the draft and does not write when the original post changed',async({page})=>{
  const writes=await editAgainst(page,[{...original,text:'Edição nova no GitHub.'},other]);
  await expect(page.locator('#status')).toContainText('A publicação mudou no GitHub',{timeout:1800});
  expect(writes).toEqual([]);
  await expect(page.locator('#token')).toHaveValue('');
  await expect(page.locator('#text')).toHaveValue('Minha nova versão em rascunho.');
  const pending=page.waitForEvent('download');
  await page.locator('#download-post').click();
  const file=await pending;
  expect(await readFile(await file.path(),'utf8')).toContain('Minha nova versão em rascunho.');
});

test('Studio can edit an unchanged original while preserving another GitHub post',async({page})=>{
  const tracked={...original,summary:'Resumo independente do formulário.'};
  const writes=await editAgainst(page,[other,tracked]);
  await expect(page.locator('#status')).toContainText('Alteração salva!');
  expect(writes.map(([method])=>method)).toEqual(['POST','POST','PATCH']);
  const index=writes[0][2].tree.find(file=>file.path==='posts.json');
  expect(JSON.parse(index.content)).toEqual([other,{...tracked,text:'Minha nova versão em rascunho.'}]);
  await expect(page.locator('#token')).toHaveValue('');
});

test('Studio invalidates an exported new post if the delayed library reveals a collision',async({page})=>{
  let release;
  const wait=new Promise(resolve=>release=resolve);
  await page.route('**/posts.json',async r=>{await wait;return r.fulfill({json:[original]})});
  try{
    await page.goto('/admin.html');
    await page.locator('#title').fill(original.title);
    await page.locator('#date').fill(original.date);
    await page.locator('#text').fill('Meu texto novo.');
    await page.locator('#post-form button[type=submit]').click();
    await expect(page.locator('#download-post')).toBeEnabled();
    release();
    await expect(page.locator('#studio-posts')).toContainText(original.title);
    await expect(page.locator('#download-post')).toBeDisabled({timeout:1500});
    await expect(page.locator('#download-entry')).toBeDisabled();
    await expect(page.locator('#status')).toContainText('mesmo arquivo');
    await expect(page.locator('#title')).toBeFocused();
    await expect(page.locator('#text')).toHaveValue('Meu texto novo.');
    await page.locator('#title').fill('Uma nova resenha');
    await page.locator('#post-form button[type=submit]').click();
    await expect(page.locator('#download-post')).toBeEnabled();
  }finally{release()}
});
