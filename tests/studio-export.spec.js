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
  await expect(page.locator('#download-entry')).toBeDisabled();
  await expect(page.locator('#status')).toContainText('Gere os arquivos novamente');
  await page.getByRole('button',{name:'Gerar arquivos para baixar'}).press('Enter');
  await expect(page.locator('#status')).toContainText('Arquivo gerado');
  const updatedWaiting=page.waitForEvent('download');
  await page.getByRole('button',{name:'Baixar entrada JSON'}).press('Enter');
  const updated=await updatedWaiting;
  expect(JSON.parse(await readFile(await updated.path(),'utf8')).text).toBe('A versão anterior não deve mais estar disponível.');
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

for(const width of [320,1280]){
  test(`Studio reveals nearby downloads and sends keyboard focus there at ${width}px`,async({page})=>{
    let calls=0;
    await page.route('https://api.github.com/**',route=>{calls++;return route.abort();});
    await page.setViewportSize({width,height:700});
    await page.goto('/admin.html');
    const category=page.locator('#post-form').getByLabel('Categoria');
    const panel=page.getByRole('region',{name:'Arquivos prontos para baixar'});
    const generate=page.getByRole('button',{name:'Gerar arquivos para baixar'});
    const markdown=page.getByRole('button',{name:'Baixar Markdown'});
    expect((await category.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(panel).toBeHidden();
    await category.selectOption('games');
    await page.getByLabel('Título do post').fill('Post de teste');
    const draft=page.getByLabel('Texto do post');
    await draft.fill('Rascunho para teste de teclado.');
    await generate.focus();
    await generate.press('Enter');
    await expect(markdown).toBeFocused();
    await expect(markdown).toBeInViewport();
    await expect(panel).toContainText('Nada foi enviado');
    await markdown.press('Tab');
    const entry=page.getByRole('button',{name:'Baixar entrada JSON'});
    await expect(entry).toBeFocused();
    await entry.press('Tab');
    const guide=panel.getByRole('link',{name:/Como publicar pelo GitHub/});
    await expect(guide).toBeFocused();
    await expect(guide).toHaveAttribute('href','https://github.com/GabrielTeodoro7/meu-site#publicar-sem-colar-um-token-no-studio');
    expect((await guide.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await draft.fill('Nova revisão');
    await expect(panel).toBeHidden();
    expect(calls).toBe(0);
  });
}

test('Studio rejects whitespace-only title and text without losing the draft',async({page})=>{
  await page.setViewportSize({width:320,height:700});
  const calls=[];
  await page.route('https://api.github.com/**',route=>{calls.push(route.request().method());return route.abort()});
  await page.goto('/admin.html');
  const title=page.locator('#title'),body=page.locator('#text'),status=page.locator('#status');
  const generate=page.getByRole('button',{name:'Gerar arquivos para baixar'});
  const download=page.locator('#download-post');
  await title.fill('   ');
  await body.fill('  Texto que deve ficar.  ');
  await generate.press('Enter');
  await expect(status).toHaveText('Escreva um título para gerar os arquivos.');
  await expect(title).toBeFocused();
  await expect(body).toHaveValue('  Texto que deve ficar.  ');
  await expect(download).toBeDisabled();
  await title.fill('  Resenha de teste  ');
  await body.fill(' \n\t ');
  await generate.press('Enter');
  await expect(status).toHaveText('Escreva o texto do post para gerar os arquivos.');
  await expect(body).toBeFocused();
  await expect(title).toHaveValue('  Resenha de teste  ');
  await expect(download).toBeDisabled();
  await body.fill('  Texto recuperado.  ');
  await generate.press('Enter');
  const pending=page.waitForEvent('download');
  await download.press('Enter');
  expect(await readFile(await (await pending).path(),'utf8')).toMatch(/^# Resenha de teste\n\n\d{4}-\d{2}-\d{2}\n\nTexto recuperado\.\n$/);
  expect(calls).toEqual([]);
});

test('Studio rejects a new post that would reuse a published filename, but allows editing it',async({page})=>{
  await page.setViewportSize({width:390,height:700});
  const published={title:'Resenha de sábado!',date:'2026-12-19',text:'Texto publicado.',category:'resenha',url:''};
  await page.route('**/posts.json',route=>route.fulfill({json:[published]}));
  const calls=[];
  await page.route('https://api.github.com/**',route=>{calls.push(route.request().method());return route.abort()});
  await page.goto('/admin.html');
  const edit=page.locator('#studio-posts').getByRole('button',{name:'Editar',exact:true});
  const title=page.locator('#title'),date=page.locator('#date'),body=page.locator('#text');
  const generate=page.getByRole('button',{name:'Gerar arquivos para baixar'});
  const download=page.locator('#download-post');
  await expect(edit).toBeVisible();
  await title.fill('RESENHA DE SABADO');
  await date.fill(published.date);
  await body.fill('Uma resenha diferente.');
  await generate.press('Enter');
  await expect(page.locator('#status')).toContainText('Esse título e essa data geram o mesmo arquivo');
  await expect(download).toBeDisabled();
  await expect(title).toBeFocused();
  await expect(body).toHaveValue('Uma resenha diferente.');

  page.once('dialog',dialog=>dialog.accept());
  await edit.click();
  await expect(body).toHaveValue(published.text);
  await body.fill('Atualização da publicação.');
  await generate.press('Enter');
  await expect(download).toBeEnabled();
  await expect(page.locator('#post-download-instructions')).toContainText('Substitua a entrada');
  const pending=page.waitForEvent('download');
  await download.press('Enter');
  const file=await pending;
  expect(file.suggestedFilename()).toBe('2026-12-19-resenha-de-sabado.md');
  expect(await readFile(await file.path(),'utf8')).toContain('Atualização da publicação.');
  expect(calls).toEqual([]);
});

test('Studio keeps local downloads available when duplicate checking is unavailable',async({page})=>{
  await page.route('**/posts.json',route=>route.abort());
  await page.goto('/admin.html');
  await expect(page.locator('#studio-posts')).toContainText('Não foi possível carregar');
  await page.locator('#title').fill('Resenha offline');
  await page.locator('#text').fill('Rascunho disponível sem rede.');
  await page.getByRole('button',{name:'Gerar arquivos para baixar'}).press('Enter');
  await expect(page.locator('#download-post')).toBeEnabled();
  await expect(page.locator('#post-download-instructions')).toContainText('Confira se o nome já existe no GitHub');
});
