const {test,expect}=require('@playwright/test');
const {readFile}=require('node:fs/promises');

test('o Studio distingue editar uma publicação de adicionar outra',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let outbound=0;
  await page.route('https://**/*',route=>{outbound++;return route.abort()});
  await page.route('**/posts.json',route=>route.fulfill({json:[
    {date:'2026-12-08',title:'Resenha original',text:'Texto original.',category:'resenha'}
  ]}));
  await page.goto('/admin.html');
  await page.locator('#studio-posts').getByRole('button',{name:'Editar'}).press('Enter');
  const downloads=page.getByRole('region',{name:'Arquivos prontos para baixar'});
  const generate=page.getByRole('button',{name:'Gerar arquivos para baixar'});
  await generate.press('Enter');
  await expect(downloads).toContainText('Substitua a entrada de “Resenha original” (2026-12-08) em posts.json');
  await expect(downloads).toContainText('Atualize posts/2026-12-08-resenha-original.md');
  await page.locator('#title').fill('Resenha revisada');
  await page.locator('#date').fill('2026-12-09');
  await generate.press('Enter');
  await expect(downloads).toContainText('Substitua a entrada de “Resenha original” (2026-12-08) em posts.json');
  await expect(downloads).toContainText('Revise a renomeação de posts/2026-12-08-resenha-original.md para posts/2026-12-09-resenha-revisada.md');
  const wait=page.waitForEvent('download');
  await page.getByRole('button',{name:'Baixar entrada JSON'}).press('Enter');
  const file=await wait;
  expect(JSON.parse(await readFile(await file.path(),'utf8'))).toEqual({date:'2026-12-09',title:'Resenha revisada',text:'Texto original.',category:'resenha',url:''});
  await page.locator('#title').fill('W'.repeat(100));
  await generate.press('Enter');
  await expect(downloads).toContainText('Revise a renomeação');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  expect(outbound).toBe(0);
});
