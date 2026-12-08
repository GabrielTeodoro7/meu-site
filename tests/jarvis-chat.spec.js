const { test, expect } = require('@playwright/test');

test('mascot answers questions on mobile without sending them anywhere', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const external = [];
  const origin = new URL(baseURL).origin;
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  await page.goto('/');
  const mascot = page.getByRole('button', { name: 'Conversar com J.A.R.V.I.S.' });
  await mascot.focus();
  await mascot.press('Enter');
  const chat = page.getByRole('dialog', { name: 'J.A.R.V.I.S.' });
  await expect(chat).toBeVisible();
  expect(await chat.evaluate(el => el.getBoundingClientRect().width)).toBeLessThan(320);
  const input = chat.getByLabel('Sua pergunta');
  await input.fill('Onde vejo as transmissões?');
  await input.press('Enter');
  await expect(chat.getByRole('link', { name: 'Abrir Ao Vivo' })).toHaveAttribute('href', '#aovivo');
  await input.fill('<img src=x> você inventa previsão?');
  await input.press('Enter');
  await expect(chat.getByText('Nesta prévia, consigo te ajudar', { exact: false })).toBeVisible();
  await expect(chat.locator('img')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(chat).not.toBeVisible();
  await expect(mascot).toBeFocused();
  expect(external).toEqual([]);
});

test('painel consults public site data and labels the announced time', async ({ page }) => {
  await page.route('**/creator.json', r => r.fulfill({ json: {
    channels: {}, videos: [], nextLive: { date: '2099-01-15T21:00:00-03:00' },
  } }));
  await page.route('**/posts.json', r => r.fulfill({ json: [{ title:'Bem-vindo à Resenha', text:'Publicado.' }] }));
  await page.goto('/');
  await page.getByRole('button', { name:'Conversar com J.A.R.V.I.S.' }).click();
  await page.getByText('Painel GT', { exact:true }).click();
  await expect(page.getByText('Próximo horário previsto:', { exact:false })).toContainText('21:00 (Brasília)');
  await expect(page.getByText('No feed: Bem-vindo à Resenha', { exact:false })).toBeVisible();
  await expect(page.getByRole('button', { name:'Ouvir resposta' })).toBeHidden();
  await page.getByRole('link', { name:'Modo Pro', exact:true }).click();
  await expect(page).toHaveURL(/pro\.html$/);
});

test('connected preview never sends audio without a click and only offers known site links', async ({ page }) => {
  await page.route('**/', async route => {
    const res = await route.fetch();
    await route.fulfill({ response:res, body:(await res.text()).replace('<dialog id="gt-chat"', '<dialog data-connected="true" id="gt-chat"') });
  });
  const calls = [];
  await page.route('**/api/jarvis/chat', r => {
    calls.push(['chat',r.request().postDataJSON()]);
    return r.fulfill({ json: { text:'<b>Resposta teste</b>', replyId:'test-reply', action:'https://unverified.invalid' } });
  });
  await page.route('**/api/jarvis/voice', r => {
    calls.push(['voice',r.request().postDataJSON()]);
    return r.fulfill({status:503});
  });
  await page.goto('/');
  await page.getByRole('button', { name:'Conversar com J.A.R.V.I.S.' }).click();
  await expect(page.getByText('suas perguntas serão enviadas à OpenAI', {exact:false})).toBeVisible();
  await page.getByRole('button', {name:'Ativar IA da OpenAI'}).click();
  await page.getByLabel('Sua pergunta').fill('Me conta mais');
  await page.getByRole('button', { name:'Enviar' }).click();
  await expect(page.getByText('<b>Resposta teste</b>', {exact:false})).toBeVisible();
  await expect(page.getByRole('log').getByRole('link')).toHaveCount(0);
  expect(calls).toEqual([['chat',{question:'Me conta mais'}]]);
  await page.getByRole('button', { name:'Ouvir resposta' }).click();
  await expect(page.getByText('Não consegui tocar a voz da OpenAI.', {exact:false})).toBeVisible();
  expect(calls).toEqual([['chat',{question:'Me conta mais'}],['voice',{replyId:'test-reply'}]]);
});

test('microphone is explicit, releases capture and lets the visitor review the transcript', async ({page}) => {
  await page.addInitScript(() => {
    window.micCalls = [];
    Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async () => {
      window.micCalls.push('permission');
      return {getTracks:() => [{stop:() => window.micCalls.push('released')}]};
    }}});
    window.MediaRecorder = class {
      static isTypeSupported(x) { return x.startsWith('audio/webm'); }
      state = 'inactive';
      start() { this.state = 'recording'; }
      stop() {
        this.state = 'inactive';
        queueMicrotask(() => { this.ondataavailable({data:new Blob(['sample'])}); this.onstop(); });
      }
    };
  });
  await page.route('**/', async route => {
    const res = await route.fetch();
    await route.fulfill({response:res,body:(await res.text()).replace('<dialog id="gt-chat"','<dialog data-connected="true" id="gt-chat"')});
  });
  const sent = [];
  await page.route('**/api/jarvis/transcribe', r => {
    sent.push(r.request().headers()['content-type']);
    return r.fulfill({json:{text:'Onde está o Arcade?'}});
  });
  await page.goto('/');
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).click();
  expect(await page.evaluate(() => window.micCalls)).toEqual([]);
  await page.getByRole('button',{name:'Ativar IA da OpenAI'}).click();
  expect(await page.evaluate(() => window.micCalls)).toEqual([]);
  await page.getByRole('button',{name:'Gravar pergunta'}).click();
  await expect(page.getByText('Microfone ligado', {exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Parar gravação'}).click();
  await expect(page.getByRole('button',{name:'Transcrever',exact:true})).toBeVisible();
  expect(sent).toEqual([]);
  expect(await page.evaluate(() => window.micCalls)).toEqual(['permission','released']);
  await page.getByRole('button',{name:'Transcrever',exact:true}).click();
  await expect(page.getByLabel('Sua pergunta')).toHaveValue('Onde está o Arcade?');
  expect(sent).toEqual(['audio/webm;codecs=opus']);
  await page.getByRole('button',{name:'Gravar pergunta'}).click();
  await expect(page.getByText('Microfone ligado',{exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Fechar chat'}).click();
  await expect.poll(() => page.evaluate(() => window.micCalls)).toEqual(['permission','released','permission','released']);
  expect(sent).toHaveLength(1);
});

test('a browser autoplay restriction leaves a manual OpenAI audio player', async ({page}) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function() { return Promise.reject(new DOMException('click required','NotAllowedError')); };
  });
  await page.route('**/', async route => {
    const res = await route.fetch();
    await route.fulfill({response:res,body:(await res.text()).replace('<dialog id="gt-chat"','<dialog data-connected="true" id="gt-chat"')});
  });
  await page.route('**/api/jarvis/chat', r => r.fulfill({json:{text:'Uma resposta.',replyId:'fixture'}}));
  await page.route('**/api/jarvis/voice', r => r.fulfill({contentType:'audio/mpeg',body:Buffer.from([1,2,3])}));
  await page.goto('/');
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).click();
  await page.getByRole('button',{name:'Ativar IA da OpenAI'}).click();
  await page.getByLabel('Sua pergunta').fill('Oi!');
  await page.getByRole('button',{name:'Enviar'}).click();
  await page.getByRole('button',{name:'Ouvir resposta'}).click();
  const audio=page.getByLabel('Áudio da resposta');
  await expect(audio).toBeVisible();
  await expect(page.getByText('Toque no player', {exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Parar voz'}).click();
  await expect(audio).toBeHidden();
  await expect(audio).not.toHaveAttribute('src',/.+/);
});
