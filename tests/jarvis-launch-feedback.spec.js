const {test,expect}=require('@playwright/test');

test.beforeEach(async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
  await page.route('https://player.kick.com/**',r=>r.abort());
});

test('uma falha ao abrir o guia mostra como tentar de novo sem prender o teclado',async({page})=>{
  let attempts=0;
  await page.route('**/jarvis-chat.js?*',r=>++attempts===1?r.abort():r.continue());
  await page.goto('/');
  const button=page.locator('#gt-bot');
  const status=page.locator('#gt-bot-status');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await button.press('Enter');
  await expect(status).toHaveText('O guia não abriu. Selecione o rosto para tentar de novo.',{timeout:3000});
  await expect(status).toBeInViewport({ratio:1});
  await expect(status).toHaveAttribute('role','status');
  await expect(button).toBeFocused();
  await expect(dialog).toBeHidden();
  await button.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(status).toBeEmpty();
  expect(attempts).toBe(2);
});

test('uma falha atrasada não atrapalha quem já voltou à busca',async({page})=>{
  let release;
  const wait=new Promise(resolve=>release=resolve);
  await page.route('**/jarvis-chat.js?*',async r=>{await wait;await r.abort()});
  try{
    await page.goto('/');
    const button=page.locator('#gt-bot');
    const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-busy','true');
    await search.fill('resenha');
    release();
    await expect(button).toHaveAccessibleName(/tentar abrir/i);
    await expect(page.locator('#gt-bot-status')).toBeEmpty();
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('resenha');
  }finally{release();}
});

test('JARVIS recupera controles de voz local após falha de rede sem iniciar o microfone',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let imports=0;
  await page.route('**/assets/serra/voice.js?*',r=>++imports===1?r.fulfill({status:503}):r.continue());
  await page.addInitScript(()=>{
    window.localVoiceStarts=0;
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:Object.assign(new EventTarget(),{getVoices:()=>[]})});
    Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:class {
      static async available(){return 'available'}
      get processLocally(){return this.local}
      set processLocally(value){this.local=value}
      start(){window.localVoiceStarts++}
    }});
  });
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.locator('#gt-chat-q');
  await input.fill('Onde eu vejo as lives?');
  await dialog.getByRole('button',{name:'Opções de voz'}).press('Enter');
  const retry=dialog.getByRole('button',{name:'Tentar carregar opções de voz novamente'});
  await expect(retry).toBeVisible();
  await expect(retry).toBeFocused();
  await expect(retry).not.toHaveAttribute('aria-disabled','true');
  await retry.press('Enter');
  await expect(dialog.getByRole('button',{name:'Ditar pergunta'})).toBeFocused();
  await expect(retry).toHaveCount(0);
  await expect(input).toHaveValue('Onde eu vejo as lives?');
  expect(imports).toBe(2);
  expect(await page.evaluate(()=>window.localVoiceStarts)).toBe(0);
});

test('leitura local não volta sozinha após colocar a página em segundo plano',async({page})=>{
  await page.addInitScript(()=>{
    const calls=window.localReading={started:0,stopped:0};
    // Headless browsers do not provide an installed Portuguese speech pack.
    for(const name of ['SpeechRecognition','webkitSpeechRecognition']){
      Object.defineProperty(window,name,{configurable:true,value:undefined});
    }
    Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{}});
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:Object.assign(new EventTarget(),{
      getVoices:()=>[{lang:'pt-BR',localService:true}],
      speak:()=>{calls.started++},
      cancel:()=>{calls.stopped++}
    })});
  });
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await dialog.getByRole('button',{name:'Opções de voz'}).press('Enter');
  const listen=dialog.getByRole('button',{name:'Ouvir resposta'});
  await expect(listen).toBeVisible();
  await listen.press('Enter');
  await expect(dialog.getByRole('button',{name:'Parar leitura'})).toBeVisible();
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(listen).toBeVisible();
  await page.evaluate(()=>{
    Reflect.deleteProperty(document,'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await page.evaluate(()=>window.localReading)).toEqual({started:1,stopped:1});
});

test('digitar durante o ditado preserva a pergunta e libera o microfone', async ({page})=>{
  await page.addInitScript(()=>{
    window.gtSessions=[];
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:Object.assign(new EventTarget(),{getVoices:()=>[]})});
    Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:class {
      static async available(){return 'available';}
      get processLocally(){return this.local;}
      set processLocally(value){this.local=value;}
      start(){window.gtSessions.push(this);}
      abort(){this.aborted=true;}
    }});
  });
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta');
  await dialog.getByRole('button',{name:'Opções de voz'}).click();
  await dialog.getByRole('button',{name:'Ditar pergunta'}).click();
  await input.fill('Onde fica o portfólio?');
  await page.evaluate(()=>window.gtSessions[0].onresult?.({results:[[{transcript:'Reconhecimento atrasado'}]]}));
  await expect(input).toHaveValue('Onde fica o portfólio?',{timeout:1200});
  await expect(input).toBeFocused();
  expect(await page.evaluate(()=>window.gtSessions[0].aborted)).toBe(true);
  await expect(dialog.getByRole('button',{name:'Ditar pergunta'})).toBeVisible();
});

test('uma nova pergunta interrompe a leitura anterior sem reproduzir outra por conta própria',async({page})=>{
  await page.addInitScript(()=>{
    const speech=window.testSpeech={started:[],stopped:0};
    for(const name of ['SpeechRecognition','webkitSpeechRecognition']){
      Object.defineProperty(window,name,{configurable:true,value:undefined});
    }
    Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text}}});
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:Object.assign(new EventTarget(),{
      getVoices:()=>[{lang:'pt-BR',localService:true}],
      speak:item=>speech.started.push(item),
      cancel:()=>{speech.stopped++}
    })});
  });
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await dialog.getByRole('button',{name:'Opções de voz'}).press('Enter');
  const input=dialog.getByLabel('Sua pergunta');
  const listen=dialog.getByRole('button',{name:'Ouvir resposta'});
  await input.fill('Qual é a KICK?');
  await input.press('Enter');
  await listen.press('Enter');
  await expect(dialog.getByRole('button',{name:'Parar leitura'})).toBeVisible();
  await input.fill('Qual é o Instagram?');
  await input.press('Enter');
  await expect(dialog.getByRole('link',{name:'Abrir Instagram'})).toBeVisible();
  await expect(listen).toBeVisible({timeout:1200});
  expect(await page.evaluate(()=>({started:testSpeech.started.length,stopped:testSpeech.stopped}))).toEqual({started:1,stopped:1});
  await listen.press('Enter');
  await page.evaluate(()=>testSpeech.started[0].onend?.());
  await expect(dialog.getByRole('button',{name:'Parar leitura'})).toBeVisible();
  expect(await page.evaluate(()=>testSpeech.started[1].text)).toContain('Instagram');
});

test('JARVIS recupera a leitura quando o serviço local lança erro síncrono',async({page})=>{
  await page.addInitScript(()=>{
    window.gtReads=0;
    for(const name of ['SpeechRecognition','webkitSpeechRecognition'])Object.defineProperty(window,name,{configurable:true,value:undefined});
    Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text}}});
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:Object.assign(new EventTarget(),{
      getVoices:()=>[{lang:'pt-BR',localService:true}],
      speak:item=>{if(++window.gtReads===1)throw new Error('Serviço local indisponível');window.gtLastRead=item;},
      cancel:()=>{}
    })});
  });
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await dialog.getByRole('button',{name:'Opções de voz'}).press('Enter');
  const listen=dialog.getByRole('button',{name:'Ouvir resposta'});
  await listen.press('Enter');
  await expect(dialog.getByText('Não consegui ler a resposta neste dispositivo.')).toBeVisible({timeout:1000});
  await expect(listen).toBeVisible();
  await listen.press('Enter');
  await expect(dialog.getByRole('button',{name:'Parar leitura'})).toBeVisible();
  await page.evaluate(()=>window.gtLastRead.onend());
  await expect(listen).toBeVisible();
  expect(errors).toEqual([]);
});

test('JARVIS mantém o texto e permite novo ditado se a criação da sessão falhar',async({page})=>{
  await page.addInitScript(()=>{
    window.gtMicCreates=0;window.gtMicStarts=0;
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:Object.assign(new EventTarget(),{getVoices:()=>[]})});
    Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:class {
      static async available(){return 'available';}
      constructor(){if(++window.gtMicCreates===1)throw new Error('Microfone indisponível');}
      get processLocally(){return this.local}
      set processLocally(v){this.local=v}
      start(){window.gtMicStarts++;window.gtMic=this}
      abort(){}
    }});
  });
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta');
  await dialog.getByRole('button',{name:'Opções de voz'}).click();
  await input.fill('Rascunho');
  const dictate=dialog.getByRole('button',{name:'Ditar pergunta'});
  await dictate.click();
  await expect(dialog.getByText('Microfone indisponível. Você pode digitar.')).toBeVisible({timeout:1000});
  await expect(input).toHaveValue('Rascunho');
  expect(await page.evaluate(()=>window.gtMicStarts)).toBe(0);
  await dictate.click();
  await page.evaluate(()=>{window.gtMic.onresult({results:[[{transcript:'Onde vejo a live?'}]]});window.gtMic.onend()});
  await expect(input).toHaveValue('Onde vejo a live?');
  await expect(dictate).toBeVisible();
  expect(errors).toEqual([]);
});

test('opções de voz: módulo pendurado permite repetir sem duplicar os controles',async({page})=>{
  await page.clock.install();
  let release,requests=0;
  const gate=new Promise(resolve=>release=resolve);
  await page.route('**/assets/serra/voice.js?*',async route=>{
    if(++requests===1)await gate;
    await route.continue().catch(()=>{});
  });
  await page.addInitScript(()=>{
    window.starts=0;
    Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:class {
      static async available(){return 'available'}
      get processLocally(){return true}
      start(){window.starts++}
    }});
  });
  try{
    await page.goto('/');
    await page.locator('#gt-bot').press('Enter');
    const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'}),input=dialog.locator('#gt-chat-q');
    await input.fill('Como vejo os cortes?');
    await dialog.getByRole('button',{name:'Opções de voz'}).press('Enter');
    await expect.poll(()=>requests).toBe(1);
    await page.clock.fastForward(8100);
    const retry=dialog.getByRole('button',{name:'Tentar carregar opções de voz novamente'});
    await expect(retry).toBeFocused({timeout:2000});
    await retry.press('Enter');
    await expect(dialog.getByRole('button',{name:'Ditar pergunta'})).toBeVisible();
    const late=page.waitForResponse(r=>r.url().includes('/voice.js?')&&!r.url().includes('retry='));
    release();
    await (await late).finished();
    await page.evaluate(()=>new Promise(r=>setTimeout(r,100)));
    await expect(dialog.locator('.voice-tools')).toHaveCount(1);
    await expect(input).toHaveValue('Como vejo os cortes?');
    expect(requests).toBe(2);
    expect(await page.evaluate(()=>window.starts)).toBe(0);
  }finally{release()}
});

test('uma verificação de ditado travada libera a digitação e ignora resposta tardia',async({page})=>{
  await page.clock.install();
  await page.addInitScript(()=>{
    window.starts=0;
    Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:class {
      static available(){return new Promise(r=>window.readyForSpeech=r)}
      get processLocally(){return true}
      start(){window.starts++}
    }});
  });
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'}),input=dialog.locator('#gt-chat-q');
  await input.fill('Onde está o canal?');
  await dialog.getByRole('button',{name:'Opções de voz'}).press('Enter');
  await page.waitForFunction(()=>!!window.readyForSpeech);
  await page.clock.fastForward(5100);
  await expect(dialog.getByText(/Não foi possível verificar o ditado local/)).toBeVisible();
  await expect(dialog.locator('.voice-trigger')).toHaveCount(0);
  await page.evaluate(()=>window.readyForSpeech('available'));
  await expect(dialog.getByRole('button',{name:'Ditar pergunta'})).toHaveCount(0);
  await expect(input).toHaveValue('Onde está o canal?');
  expect(await page.evaluate(()=>window.starts)).toBe(0);
});
