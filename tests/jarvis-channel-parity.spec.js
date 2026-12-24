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
