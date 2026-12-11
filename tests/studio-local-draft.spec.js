const {test,expect}=require('@playwright/test');
const {readFile}=require('node:fs/promises');
const current={
  title:'Rascunho da resenha',date:'2026-12-08',category:'games',
  url:'https://youtu.be/abcdefghijk',text:''
};
function makeFile(data){
  return {name:'gt-rascunho.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))};
}

test('Studio backs up an incomplete draft and reopens it without saving a token',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let calls=0;
  await page.route('https://api.github.com/**',r=>{calls++;return r.abort()});
  await page.goto('/admin.html');
  await page.locator('#post-direct summary').click();
  await page.locator('#token').fill('github_pat_TESTE_NUNCA_EXPORTAR');
  await page.locator('#title').fill(current.title);
  await page.locator('#date').fill(current.date);
  await page.locator('#post-category').selectOption(current.category);
  await page.locator('#post-video').fill(current.url);
  await page.getByText('Rascunho local',{exact:true}).click();
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Baixar rascunho JSON'}).click({timeout:1400});
  const file=await download;
  const raw=await readFile(await file.path(),'utf8');
  expect(raw).not.toContain('github_pat_');
  expect(JSON.parse(raw)).toEqual({format:'universo-gt-draft-v1',...current});
  page.once('dialog',d=>d.accept());
  await page.reload();
  await page.getByText('Rascunho local',{exact:true}).click();
  const chooser=page.waitForEvent('filechooser');
  await page.getByRole('button',{name:'Abrir rascunho JSON'}).click();
  await (await chooser).setFiles(await file.path());
  await expect(page.locator('#title')).toHaveValue(current.title);
  await expect(page.locator('#date')).toHaveValue(current.date);
  await expect(page.locator('#post-category')).toHaveValue(current.category);
  await expect(page.locator('#post-video')).toHaveValue(current.url);
  await expect(page.locator('#text')).toHaveValue('');
  await expect(page.locator('#token')).toHaveValue('');
  await expect(page.locator('#download-post')).toBeDisabled();
  await expect(page.locator('#draft-status')).toContainText('Nada foi publicado');
  expect(calls).toBe(0);
});

test('Studio leaves the open draft intact if the file is invalid or replacement declined',async({page})=>{
  await page.goto('/admin.html');
  const input=page.locator('#import-draft'), title=page.locator('#title');
  await title.fill('Rascunho atual');
  await input.setInputFiles(makeFile({format:'universo-gt-draft-v1',...current,category:'não existe'}),{timeout:1400});
  await expect(page.locator('#draft-status')).toContainText('Arquivo de rascunho inválido');
  await expect(title).toHaveValue('Rascunho atual');
  await input.setInputFiles(makeFile({format:'universo-gt-draft-v1',...current,token:'mock-token'}));
  await expect(page.locator('#draft-status')).toContainText('Arquivo de rascunho inválido');
  await expect(page.locator('#token')).toHaveValue('');
  page.once('dialog',d=>d.dismiss());
  await input.setInputFiles(makeFile({format:'universo-gt-draft-v1',...current}));
  await expect(page.locator('#draft-status')).toContainText('mantido');
  await expect(title).toHaveValue('Rascunho atual');
  page.once('dialog',d=>d.accept());
  await input.setInputFiles(makeFile({format:'universo-gt-draft-v1',...current}));
  await expect(title).toHaveValue(current.title);
});
