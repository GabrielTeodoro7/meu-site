const { test, expect, chromium } = require('@playwright/test');

test('the private rehearsal connects the consented mock microphone, chat and audio end to end', async () => {
  const { startDemo } = await import('../jarvis-server/demo.mjs');
  const demo = await startDemo();
  let browser;
  try {
    browser = await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
    const context = await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',permissions:['microphone']});
    const page = await context.newPage();
    const external = [];
    await page.route('**/*',r => {
      const url = new URL(r.request().url());
      if (url.origin === demo.origin || url.protocol === 'blob:') return r.continue();
      external.push(url.href);
      return r.abort();
    });
    await page.goto(demo.origin);
    await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).click();
    await expect(page.getByText('Simulação local:',{exact:false})).toBeVisible();
    await page.getByRole('button',{name:'Ativar IA da OpenAI'}).click();
    await page.getByRole('button',{name:'Gravar pergunta'}).click();
    await expect(page.getByText('Microfone ligado',{exact:false})).toBeVisible();
    // Allow at least one frame from Chromium's synthetic audio device.
    await page.waitForTimeout(550);
    await page.getByRole('button',{name:'Parar gravação'}).click();
    const transcription = page.waitForResponse(r => r.url().endsWith('/transcribe'));
    await page.getByRole('button',{name:'Transcrever',exact:true}).click();
    expect((await transcription).status()).toBe(200);
    await expect(page.getByLabel('Sua pergunta')).toHaveValue('Onde fica o Arcade?');
    await page.getByRole('button',{name:'Enviar'}).click();
    await expect(page.getByRole('link',{name:'Abrir Arcade',exact:true})).toHaveAttribute('href','#gt-arcade');
    const speech = page.waitForResponse(r => r.url().endsWith('/voice'));
    await page.getByRole('button',{name:'Ouvir resposta'}).click();
    expect((await speech).status()).toBe(200);
    expect(external).toEqual([]);
  } finally {
    if (browser) await browser.close();
    await demo.close();
  }
});
