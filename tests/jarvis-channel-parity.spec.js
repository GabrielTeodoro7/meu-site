const {test,expect}=require('@playwright/test');
test('JARVIS lists only validated channels that are actually shown in Ao Vivo',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({json:{nextLive:null,videos:[],channels:{
    tiktok:'https://www.tiktok.com/@example',
    youtube:'https://youtu.be/abcdefghijk',
    instagram:'https://www.instagram.com/example/',
    kick:'https://example.invalid/pretend-kick',
    twitch:'https://www.twitch.tv:444/example'
  }}}));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.locator('#live-links a')).toHaveCount(2);
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await dialog.getByText('Painel GT',{exact:true}).click();
  await expect(dialog.getByText('Sem horário futuro anunciado.',{exact:false})).toBeVisible();
  const input=dialog.getByLabel('Sua pergunta');
  await input.fill('Quais canais da live?');
  await input.press('Enter');
  await expect(dialog.locator('#gt-chat-log p').last()).toContainText('Canais com link no Universo GT: TikTok, YouTube. Os links ficam em Ao Vivo.',{timeout:1800});
  await dialog.getByRole('link',{name:'Abrir Ao Vivo'}).press('Enter');
  await expect(page.locator('#aovivo h2')).toBeFocused();
});

test('JARVIS answers microphone questions without opening the live section or requesting audio',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const voiceRequests=[];
  page.on('request',request=>{if(new URL(request.url()).pathname.endsWith('/voice.js')) voiceRequests.push(request.url())});
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta');
  await input.fill('Como ativo o microfone?');
  await input.press('Enter');
  const reply=dialog.locator('#gt-chat-log p').last();
  await expect(reply).toContainText('não é a voz do ChatGPT');
  await expect(reply.getByRole('link',{name:'Abrir Ao Vivo'})).toHaveCount(0);
  expect(voiceRequests).toHaveLength(0);
  await input.fill('Onde vejo a live?');
  await input.press('Enter');
  await expect(reply.getByRole('link',{name:'Abrir Ao Vivo'})).toBeVisible();
});

test('JARVIS exposes prefixed on-device dictation without activating the microphone until requested',async({page})=>{
  await page.addInitScript(()=>{
    Reflect.deleteProperty(window,'speechSynthesis');
    Reflect.deleteProperty(window,'SpeechRecognition');
    window.gtVoiceStarts=0;
    window.webkitSpeechRecognition=class {
      static async available({langs,processLocally}){
        return processLocally && langs[0]==='pt-BR'?'available':'unavailable';
      }
      get processLocally(){return this.local;}
      set processLocally(value){this.local=value;}
      start(){
        if(!this.local||this.lang!=='pt-BR') throw new Error('Only local pt-BR is permitted');
        window.gtVoiceStarts++;
        this.onresult({results:[[{transcript:'Onde vejo a live?'}]]});
        this.onend();
      }
    };
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  expect(await page.evaluate(()=>['speechSynthesis' in window,!!window.SpeechRecognition])).toEqual([false,false]);
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await dialog.getByRole('button',{name:'Opções de voz'}).click({timeout:3000});
  expect(await page.evaluate(()=>window.gtVoiceStarts)).toBe(0);
  await dialog.getByRole('button',{name:'Ditar pergunta'}).click();
  await expect(dialog.getByLabel('Sua pergunta')).toHaveValue('Onde vejo a live?');
  await expect(dialog.locator('.gt-ask')).toHaveCount(0);
  expect(await page.evaluate(()=>window.gtVoiceStarts)).toBe(1);
});

test('JARVIS ignores late dictation events after explicit cancellation',async({page})=>{
  await page.addInitScript(()=>{
    window.gtSessions=[];
    window.SpeechRecognition=class {
      static async available(){return 'available';}
      get processLocally(){return this.local;}
      set processLocally(value){this.local=value;}
      start(){window.gtSessions.push(this);}
      abort(){this.aborted=true;}
    };
  });
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await dialog.getByRole('button',{name:'Opções de voz'}).click();
  await dialog.getByRole('button',{name:'Ditar pergunta'}).click();
  await dialog.getByRole('button',{name:'Parar ditado'}).click();
  expect(await page.evaluate(()=>window.gtSessions[0].aborted)).toBe(true);
  await page.evaluate(()=>window.gtSessions[0].onresult?.({results:[[{transcript:'Ditado cancelado'}]]}));
  await expect(dialog.getByLabel('Sua pergunta')).toHaveValue('',{timeout:2000});
  await dialog.getByRole('button',{name:'Ditar pergunta'}).click();
  await page.evaluate(()=>{
    window.gtSessions[0].onend?.();
    window.gtSessions[1].onresult?.({results:[[{transcript:'Onde vejo os clipes?'}]]});
  });
  await expect(dialog.getByLabel('Sua pergunta')).toHaveValue('Onde vejo os clipes?');
  await expect(dialog.locator('.gt-ask')).toHaveCount(0);
});

for(const exit of ['visibilitychange','pagehide']){
  test('JARVIS stops local dictation on '+exit+' and never restarts it automatically',async({page})=>{
    await page.addInitScript(()=>{
      window.gtSessions=[];
      window.SpeechRecognition=class {
        static async available(){return 'available';}
        get processLocally(){return this.local;}
        set processLocally(value){this.local=value;}
        start(){window.gtSessions.push(this);}
        abort(){this.aborted=true;}
      };
    });
    await page.goto('/');
    await page.locator('#gt-bot').press('Enter');
    const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
    const input=dialog.getByLabel('Sua pergunta');
    await dialog.getByRole('button',{name:'Opções de voz'}).click();
    await input.fill('Rascunho existente');
    await dialog.getByRole('button',{name:'Ditar pergunta'}).click();
    await page.evaluate(eventName=>{
      if(eventName==='visibilitychange'){
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event(eventName));
      }else window.dispatchEvent(new PageTransitionEvent(eventName,{persisted:true}));
      window.gtSessions[0].onresult?.({results:[[{transcript:'Resultado recebido em segundo plano'}]]});
    },exit);
    expect(await page.evaluate(()=>window.gtSessions[0].aborted)).toBe(true);
    await expect(input).toHaveValue('Rascunho existente');
    await page.evaluate(eventName=>{
      if(eventName==='visibilitychange'){
        Reflect.deleteProperty(document,'hidden');
        document.dispatchEvent(new Event(eventName));
      }else window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    },exit);
    expect(await page.evaluate(()=>window.gtSessions.length)).toBe(1);
    await dialog.getByRole('button',{name:'Ditar pergunta'}).click();
    expect(await page.evaluate(()=>window.gtSessions.length)).toBe(2);
    await expect(dialog.locator('.gt-ask')).toHaveCount(0);
  });
}

for(const method of ['Enter','atalho'])test('JARVIS encerra o ditado ao perguntar por '+method,async({page})=>{
  await page.addInitScript(()=>{
    window.gtSessions=[];
    window.SpeechRecognition=class {
      static async available(){return 'available';}
      get processLocally(){return this.local;}
      set processLocally(value){this.local=value;}
      start(){window.gtSessions.push(this);}
      abort(){this.aborted=true;}
    };
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta');
  await dialog.getByRole('button',{name:'Opções de voz'}).click();
  await input.fill('Onde vejo a live?');
  await dialog.getByRole('button',{name:'Ditar pergunta'}).click();
  if(method==='Enter') await input.press('Enter');
  else await dialog.getByRole('button',{name:'Tem live?',exact:true}).click();
  await expect(dialog.locator('.gt-ask')).toHaveText(method==='Enter'?'Você: Onde vejo a live?':'Você: Tem live?');
  expect(await page.evaluate(()=>window.gtSessions[0].aborted)).toBe(true);
  await page.evaluate(()=>window.gtSessions[0].onresult?.({results:[[{transcript:'Resultado antigo'}]]}));
  await expect(input).toHaveValue(method==='Enter'?'':'Onde vejo a live?');
  await expect(dialog.getByRole('button',{name:'Ditar pergunta'})).toBeVisible();
  expect(await page.evaluate(()=>window.gtSessions.length)).toBe(1);
});

test('JARVIS libera o ditado após erro mesmo sem evento de encerramento',async({page})=>{
  await page.addInitScript(()=>{
    window.gtSessions=[];
    window.SpeechRecognition=class {
      static async available(){return 'available';}
      get processLocally(){return this.local;}
      set processLocally(value){this.local=value;}
      start(){window.gtSessions.push(this);}
      abort(){this.aborted=true;}
    };
  });
  await page.setViewportSize({width:320,height:680});
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta');
  await dialog.getByRole('button',{name:'Opções de voz'}).click();
  await input.fill('Rascunho por texto');
  const dictate=dialog.getByRole('button',{name:'Ditar pergunta'});
  await dictate.click();
  await page.evaluate(()=>{
    const session=window.gtSessions[0];
    session.onerror({error:'not-allowed'});
    session.onresult?.({results:[[{transcript:'Resultado da sessão com erro'}]]});
  });
  await expect(dialog.getByText('Microfone indisponível. Você pode digitar.')).toBeVisible();
  await expect(dictate).toBeVisible({timeout:2000});
  await expect(input).toHaveValue('Rascunho por texto');
  expect(await page.evaluate(()=>window.gtSessions[0].aborted)).toBe(true);
  await dictate.click();
  await page.evaluate(()=>{
    window.gtSessions[0].onend?.();
    window.gtSessions[1].onresult({results:[[{transcript:'Onde vejo os clipes?'}]]});
    window.gtSessions[1].onend();
  });
  await expect(input).toHaveValue('Onde vejo os clipes?');
  await expect(dialog.locator('.gt-ask')).toHaveCount(0);
});
