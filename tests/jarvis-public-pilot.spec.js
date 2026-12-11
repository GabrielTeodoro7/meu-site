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
  await expect(dialog.getByRole('link',{name:'Abrir Memória de Sinais'})).toHaveAttribute('href','#gt-memory');
  await input.fill('<img src=never> uma pergunta desconhecida');
  await input.press('Enter');
  await expect(dialog.getByText('Essa eu ainda não consigo responder',{exact:false})).toBeVisible();
  await expect(dialog.locator('#gt-chat-log img')).toHaveCount(0);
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

test('the hologram loads only when opened and conversation uses transient context', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  const events=[];
  page.on('request',r=>events.push([new URL(r.url()).pathname,r.method()]));
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{tiktok:'https://www.tiktok.com/@example'},nextLive:null,videos:[]}}));
  await page.goto('/',{waitUntil:'networkidle'});
  expect(events.some(([url])=>url.endsWith('/gt-jarvis-hologram.svg'))).toBe(false);
  const button=page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'});
  await button.click();
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await expect.poll(async()=>dialog.locator('[data-hologram]').evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  await expect(dialog.locator('.gt-hologram')).toBeVisible();
  await dialog.getByRole('button',{name:'Quero jogar',exact:true}).click();
  await expect(dialog.getByText('Você prefere testar seu reflexo', {exact:false})).toBeVisible();
  const input=dialog.getByLabel('Sua pergunta');
  await input.fill('E como?');
  await input.press('Enter');
  await expect(dialog.getByText('Pra uma partida rápida', {exact:false})).toBeVisible();
  await input.fill('E quais canais da live?');
  await input.press('Enter');
  await expect(dialog.getByText('Canais com link no Universo GT: TikTok', {exact:false})).toBeVisible();
  await expect(dialog.getByRole('link',{name:'Abrir Ao Vivo'})).toHaveAttribute('href','#aovivo');
  await input.fill('rascunho privado');
  await page.keyboard.press('Escape');
  await button.click();
  await expect(input).toHaveValue('');
  await expect(dialog.getByText('Você: E como?',{exact:true})).toHaveCount(0);
  await input.fill('E como?');
  await input.press('Enter');
  await expect(dialog.getByText('Essa eu ainda não consigo responder',{exact:false})).toBeVisible();
  expect(events.every(([url,method])=>method==='GET'&&!url.includes('/api/'))).toBe(true);
});

test('signal stylesheet is parsed as CSS with live standby and its reduced-motion rules',async ({page})=>{
  await page.goto('/');
  const valid=await page.evaluate(()=>{
    const sheet=[...document.styleSheets].find(s=>s.href && new URL(s.href).pathname.endsWith('/jarvis-signal.css'));
    const rules=[...(sheet?.cssRules || [])];
    return rules.some(r=>r.selectorText?.startsWith('.live-status[data-live-phase=') && r.style?.animationName==='liveStandby') &&
      rules.some(r=>r.conditionText==='(prefers-reduced-motion: reduce)');
  });
  expect(valid).toBe(true);
});

async function openBriefing(page) {
  await page.goto('/');
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).click();
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await dialog.getByText('Painel GT',{exact:true}).click();
  return dialog;
}

test('JARVIS counts video links in config and posts once, matching the public feed',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({json:{videos:[
    {title:'Vídeo A',url:'https://youtu.be/abcdefghijk'},
    {title:'Não listado',url:'https://youtube.example/abcdefghijk'},
    {url:'https://youtu.be/aaaaaaaaaaa'}
  ]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[
    {title:'Repetido',url:'https://youtu.be/abcdefghijk'},
    {title:'Vídeo B',url:'https://youtu.be/bbbbbbbbbbb'},
    {title:'Só texto'}
  ]}));
  const dialog=await openBriefing(page);
  await expect(dialog.getByText('2 vídeos na lista.',{exact:false})).toBeVisible();
  await dialog.getByRole('button',{name:'Ver clipes'}).click();
  await expect(dialog.locator('#gt-chat-log')).toContainText('Posso abrir a lista de vídeos');
  await dialog.getByRole('link',{name:'Abrir Vídeos'}).press('Enter');
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('#conteudo h2')).toBeFocused();
  await expect(page.locator('[data-filter=videos]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#creator-feed article')).toHaveCount(2);
});

test('JARVIS offers Arcade when videos really are absent, not when the catalog failed',async({page})=>{
  let status=200;
  await page.route('**/creator.json',r=>status===200?r.fulfill({json:{videos:[]}}):r.fulfill({status,body:'Unavailable'}));
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Só texto'}]}));
  const dialog=await openBriefing(page);
  await expect(dialog.getByText('Nenhum vídeo listado.',{exact:false})).toBeVisible();
  await dialog.getByRole('button',{name:'Ver clipes'}).click();
  await expect(dialog.getByRole('link',{name:'Jogar no Arcade'})).toHaveAttribute('href','#gt-arcade');
  await expect(dialog.getByRole('link',{name:'Abrir Vídeos'})).toHaveAttribute('href','#conteudo');
  await page.keyboard.press('Escape');
  status=503;
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).click();
  await dialog.getByRole('button',{name:'Ver clipes'}).click();
  await expect(dialog.locator('#gt-chat-log')).toContainText('Ainda não consegui confirmar a lista.');
  await expect(dialog.getByRole('link',{name:'Jogar no Arcade'})).toHaveCount(0);
  await expect(dialog.getByRole('link',{name:'Abrir Vídeos'})).toHaveAttribute('href','#conteudo');
});

test('JARVIS explains Arcade modes and opens the actual memory station',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).click();
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const log=dialog.locator('#gt-chat-log');
  const ask=async question=>{
    const input=dialog.getByLabel('Sua pergunta');
    await input.fill(question);
    await input.press('Enter');
  };
  await ask('Como eu jogo Reflexo?');
  await expect(log).toContainText('AGORA!');
  await expect(log).toContainText('antes do sinal, a rodada não conta');
  await ask('E o Desafio?');
  await expect(log).toContainText('Clássico tem 6 pares');
  await expect(log).toContainText('Desafio tem 8');
  await expect(log).toContainText('recorde próprio neste dispositivo');
  const memory=log.getByRole('link',{name:'Abrir Memória de Sinais'});
  await expect(memory).toHaveAttribute('href','#gt-memory');
  await memory.click();
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/#gt-memory$/);
  await page.getByRole('button',{name:'Desafio · 8 pares'}).click();
  await expect(page.locator('.memory-card')).toHaveCount(16);
});
