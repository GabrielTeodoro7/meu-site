const {test,expect}=require('@playwright/test');
const {readFile}=require('node:fs/promises');

test('Studio prepares and downloads a post without GitHub credentials or writes',async({page})=>{
  let apiCalls=0;
  await page.route('https://api.github.com/**',route=>{apiCalls++;return route.abort();});
  await page.setViewportSize({width:390,height:844});
  await page.goto('/admin.html');
  await page.locator('#title').fill('Teste de exportação');
  await page.locator('#date').fill('2026-12-08');
  await page.locator('#text').fill('Conteúdo em revisão.');
  await page.locator('#post-form button[type=submit]').click();
  await expect(page.locator('#post-export')).toHaveAttribute('open','');
  const waiting=page.waitForEvent('download');
  await page.locator('#download-post').click();
  const file=await waiting;
  expect(file.suggestedFilename()).toBe('2026-12-08-teste-de-exportacao.md');
  expect(await readFile(await file.path(),'utf8')).toBe('# Teste de exportação\n\n2026-12-08\n\nConteúdo em revisão.\n');
  const entryWaiting=page.waitForEvent('download');
  await page.getByRole('button',{name:'Baixar entrada JSON'}).click();
  const entry=await entryWaiting;
  expect(entry.suggestedFilename()).toBe('2026-12-08-teste-de-exportacao-entrada.json');
  expect(JSON.parse(await readFile(await entry.path(),'utf8'))).toEqual({
    date:'2026-12-08',title:'Teste de exportação',text:'Conteúdo em revisão.',category:'resenha',url:'',
  });
  await page.locator('#text').fill('A versão anterior não deve mais estar disponível.');
  await expect(page.locator('#download-post')).toBeDisabled();
  await expect(page.getByRole('button',{name:'Baixar entrada JSON'})).toBeDisabled();
  expect(apiCalls).toBe(0);
});

test('the token field is cleared even when publication stops before API access',async({page})=>{
  let apiCalls=0;
  await page.route('https://api.github.com/**',route=>{apiCalls++;return route.abort();});
  await page.goto('/admin.html');
  await page.locator('#post-direct summary').click();
  await page.locator('#token').fill('github_pat_VALUE_ONLY_FOR_LOCAL_TEST');
  await page.locator('#publish').click();
  await expect(page.locator('#status')).toContainText('Gere o arquivo');
  await expect(page.locator('#token')).toHaveValue('');
  expect(apiCalls).toBe(0);
});
