const { test, expect } = require('@playwright/test');

test('salto tardio da âncora não interrompe a digitação nem prende o Tab',async({page})=>{
  await page.setViewportSize({width:1280,height:740});
  await page.route('https://**/*',r=>r.abort());
  await page.goto('/#conteudo');
  const search=page.locator('#creator-search');
  await search.click();
  await search.pressSequentially('res');
  // Reproduz a transferência para a seção feita pelo WebKit após a entrada.
  await page.locator('#conteudo').evaluate(el=>el.focus());
  await page.keyboard.type('enha');
  await expect(search).toHaveValue('resenha',{timeout:1200});
  await search.press('Tab');
  await expect(search).not.toBeFocused();
  await page.locator('#conteudo').evaluate(el=>el.focus());
  await expect(page.locator('#conteudo')).toBeFocused();
});

test('clique fora da busca durante a digitação libera o foco para a seção',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://**/*',r=>r.abort());
  await page.goto('/#conteudo');
  const search=page.locator('#creator-search');
  await search.click();
  await search.pressSequentially('yt');
  await expect(search).toBeFocused();
  await page.locator('#conteudo h2').click();
  await expect(search).not.toBeFocused();
  await expect(search).toHaveValue('yt');
});
