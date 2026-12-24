const {test,expect}=require('@playwright/test');
const {execFileSync}=require('node:child_process');
const {mkdtempSync,rmSync}=require('node:fs');
const {readFile}=require('node:fs/promises');
const {tmpdir}=require('node:os');
const {join}=require('node:path');

test('a versão pública do Studio exporta sem pedir token nem gravar no GitHub', async({page})=>{
  const dir=mkdtempSync(join(tmpdir(),'gt-studio-'));
  try{
    execFileSync('bash',['.github/scripts/build_public_site.sh',dir]);
    await page.route('**/admin.html',route=>route.fulfill({path:join(dir,'admin.html'),contentType:'text/html; charset=utf-8'}));
    const unexpected=[];
    page.on('pageerror',error=>unexpected.push(error.message));
    await page.route('https://api.github.com/**',route=>{unexpected.push(route.request().method());return route.abort();});
    await page.setViewportSize({width:390,height:844});
    await page.goto('/admin.html');
    await expect(page.locator('input[type=password], #publish, #cfg-save')).toHaveCount(0);
    await expect(page.locator('#studio-posts').getByRole('button',{name:'Editar',exact:true}).first()).toBeVisible();
    await expect(page.locator('#studio-posts').getByRole('button',{name:'Excluir',exact:true})).toHaveCount(0);
    await page.locator('#title').fill('Resenha de teste');
    await page.locator('#text').fill('Rascunho que nunca sai do navegador.');
    await page.getByRole('button',{name:'Gerar arquivos para baixar'}).click();
    const post=page.waitForEvent('download');
    await page.locator('#download-post').click();
    expect(await readFile(await (await post).path(),'utf8')).toContain('Rascunho que nunca sai do navegador.');
    await expect(page.locator('#cfg-download')).toBeEnabled();
    await page.locator('#cfg-live-title').fill('Agenda de teste');
    await page.locator('#cfg-live-date').fill('2026-12-24T18:00');
    const config=page.waitForEvent('download');
    await page.locator('#cfg-download').click();
    expect(JSON.parse(await readFile(await (await config).path(),'utf8')).nextLive.title).toBe('Agenda de teste');
    await expect(page.locator('#cfg-live-title')).toHaveValue('Agenda de teste');
    await page.locator('#creator-settings').evaluate(form=>form.requestSubmit());
    await expect(page.locator('#cfg-live-title')).toHaveValue('Agenda de teste');
    expect(unexpected).toEqual([]);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
