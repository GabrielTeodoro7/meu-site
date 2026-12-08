const {test,expect} = require('@playwright/test');

test('public pilot loads on activation, accepts keyboard and never transmits the question', async ({page,baseURL}) => {
  await page.setViewportSize({width:320,height:640});
  const events=[];
  page.on('request', r => events.push([new URL(r.url()).pathname,r.method()]));
  await page.goto('/',{waitUntil:'networkidle'});
  expect(events.some(([url])=>url.endsWith('/jarvis-chat.js'))).toBe(false);
  const mascot=page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'});
  await mascot.focus();
  await mascot.press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await expect(dialog.getByText('Prévia em texto',{exact:false})).toBeVisible();
  expect(events.some(([url])=>url.endsWith('/jarvis-chat.js'))).toBe(true);
  expect(await dialog.evaluate(el=>el.getBoundingClientRect().width)).toBeLessThan(320);
  const input=dialog.getByLabel('Sua pergunta');
  await input.fill('Como eu jogo Memória?');
  await input.press('Enter');
  await expect(dialog.getByRole('link',{name:'Abrir o Arcade'})).toHaveAttribute('href','#gt-arcade');
  await input.fill('<img src=never> uma pergunta desconhecida');
  await input.press('Enter');
  await expect(dialog.getByText('Nesta prévia, consigo te ajudar',{exact:false})).toBeVisible();
  await expect(dialog.locator('img')).toHaveCount(0);
  expect(events.some(([url,method])=>method!=='GET'||url.includes('never')||url.includes('/api/'))).toBe(false);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(mascot).toBeFocused();
});

test('public briefing uses announced date and recent public post; actions stay inside GT', async ({page}) => {
  await page.route('**/creator.json',r=>r.fulfill({json:{nextLive:{date:'2099-01-15T21:00:00-03:00'},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Bem-vindo à Resenha',text:'Já publicado.'}]}));
  await page.goto('/');
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).click();
  await page.getByText('Painel GT',{exact:true}).click();
  await expect(page.getByText('Próximo horário previsto:',{exact:false})).toContainText('21:00 (Brasília)');
  await expect(page.getByText('No feed: Bem-vindo à Resenha',{exact:false})).toBeVisible();
  await page.getByRole('link',{name:'Modo Pro',exact:true}).click();
  await expect(page).toHaveURL(/pro\.html$/);
});
