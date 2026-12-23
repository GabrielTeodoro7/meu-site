const {test,expect}=require('@playwright/test');

test('JARVIS opens and focuses the section from a chat reply',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto('/');
  const mascot=page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'});
  await mascot.press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta');
  await input.fill('Como eu jogo Memória?');
  await input.press('Enter');
  await dialog.getByRole('link',{name:'Abrir Memória de Sinais'}).press('Enter');
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/#gt-memory$/);
  const heading=page.locator('#memory-title');
  await expect(heading).toBeFocused({timeout:1500});
  await expect(heading).toBeInViewport();
  await page.keyboard.press('Tab');
  await expect(page.locator('#memory-start')).toBeFocused();
});

test('JARVIS briefing keeps modified links native and focuses a direct destination',async({page})=>{
  await page.goto('/');
  const mascot=page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'});
  await mascot.press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await dialog.getByText('Painel GT',{exact:true}).click();
  const link=dialog.getByRole('link',{name:'Agenda GT',exact:true});
  await link.dispatchEvent('click',{ctrlKey:true,bubbles:true,cancelable:true});
  await expect(dialog).toBeVisible({timeout:1500});
  await link.press('Enter');
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/#aovivo$/);
  await expect(page.locator('#aovivo h2')).toBeFocused();
  await expect(page.locator('#aovivo h2')).toBeInViewport();
});

test('JARVIS panel opens the video filter and points to TikTok when the list is empty',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{tiktok:'https://www.tiktok.com/@exemplo'},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Só texto',category:'resenha'}]}));
  await page.goto('/');
  const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
  await search.fill('Termo que não deveria continuar');
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await dialog.getByText('Painel GT',{exact:true}).click();
  await dialog.getByRole('link',{name:'Clipes',exact:true}).press('Enter');
  await expect(page.locator('#conteudo h2')).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(page.locator('#creator-feed').getByRole('link',{name:'Abrir perfil no TikTok'})).toHaveAttribute('href','https://www.tiktok.com/@exemplo');
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('O guia local reconhece os objetos do estúdio e direciona o teclado',async({page})=>{
  await page.setViewportSize({width:375,height:812});
  await page.goto('/');
  const guide=page.locator('#gt-bot'),input=page.locator('#gt-chat-q');
  await guide.press('Enter');
  for(const [question,href] of [
    ['Me explica o estúdio','#inicio'],['Luvas','#muay-thai'],
    ['E o controle?','#gt-arcade'],['Microfone','#aovivo'],['Monitor','#conteudo'],
    ['Crucifixo','#fe'],['Fone','#aovivo'],['Letreiro','#redes'],['Onde fica a abertura?','#inicio'],['E o casaco?','#historia']
  ]){
    await input.fill(question);
    await input.press('Enter');
    await expect(page.locator('#gt-chat-log p').last().locator('a').first()).toHaveAttribute('href',href);
  }
  await page.locator('#gt-chat-log p').last().locator('a').press('Enter');
  await expect(page.locator('#historia h2')).toBeFocused();
  await expect(page.locator('#historia h2')).toBeInViewport();
});
