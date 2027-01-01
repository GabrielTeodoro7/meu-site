const {test,expect}=require('@playwright/test');
const {readFile}=require('node:fs/promises');

const now='2026-12-08T18:00:00Z';
async function setAgenda(page,date,title='Live de teste',path='/#aovivo') {
  await page.clock.install({time:new Date(now)});
  await page.route('**/creator.json',route=>route.fulfill({json:{
    channels:{tiktok:'https://www.tiktok.com/@ugabrielteodoro'},
    nextLive:{date,title},
    videos:[]
  }}));
  await page.goto(path);
}

test('agenda expirando não declara live e remove a opção de calendário',async({page})=>{
  await setAgenda(page,'2026-12-08T15:02:00-03:00');
  const badge=page.locator('#live-status');
  await expect(badge).toHaveText('Próxima live agendada');
  await expect(badge).toHaveAttribute('data-live-phase','scheduled');
  await expect(page.locator('#next-live time')).toHaveAttribute('datetime','2026-12-08T18:02:00.000Z');
  const filePromise=page.waitForEvent('download');
  await page.locator('#live-calendar').click();
  const file=await filePromise;
  expect(await readFile(await file.path(),'utf8')).toContain('DTSTART:20261208T180200Z');
  await page.clock.fastForward(125000);
  await expect(badge).toHaveText('Horário previsto passou');
  await expect(badge).toHaveAttribute('data-live-phase','expired');
  await expect(page.locator('#live-calendar')).toBeHidden();
  await expect(page.locator('#live-countdown')).toContainText('não confirma');
  await expect(page.getByRole('link',{name:'Lives no TikTok'})).toBeVisible();
});

test('abertura com data no passado não oferece adicionar ao calendário',async({page})=>{
  await setAgenda(page,'2026-12-08T17:59:00Z');
  await expect(page.locator('#live-status')).toHaveText('Horário previsto passou');
  await expect(page.locator('#live-calendar')).toBeHidden();
});

test('data sem fuso não vira um horário confirmado',async({page})=>{
  await setAgenda(page,'2026-12-08T19:00:00');
  await expect(page.getByRole('link',{name:'Lives no TikTok'})).toBeVisible();
  await expect(page.locator('#live-status')).toHaveText('Agenda a definir');
  await expect(page.locator('#live-calendar')).toBeHidden();
});

test('mobile broadcast deck only shows configured channels and no fake live status',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',route=>route.fulfill({json:{
    channels:{tiktok:'https://www.tiktok.com/@ugabrielteodoro',kick:'',twitch:'',youtube:''},nextLive:null,videos:[]
  }}));
  await page.goto('/#aovivo');
  const deck=page.locator('#live-links');
  const twitch=deck.getByRole('link',{name:/twitch/i});
  const channel=deck.getByRole('link',{name:'Lives no TikTok'});
  await expect(channel).toBeVisible();
  await expect(twitch).toHaveCount(0);
  await expect(page.locator('#live-status')).toHaveText('Agenda a definir');
  expect((await channel.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect((await channel.boundingBox()).width).toBeGreaterThan(200);
});

test('streamer decoration is static when requested; missing channels render a clear state',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('**/creator.json',route=>route.fulfill({json:{channels:{},nextLive:null,videos:[]}}));
  await page.goto('/#aovivo');
  await expect(page.locator('#live-links')).toHaveText('Nenhum canal de transmissão publicado.');
  await expect(page.locator('.live-screen-icon')).toHaveCSS('animation-name','none');
});


test('calendar download preserves UTF-8 and punctuation with a stable agenda URL',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const title='Animação 🎮, café; estreia \\ resenha: '+ 'ação 🎬 '.repeat(18).trim();
  await setAgenda(page,'2026-12-08T15:30:00-03:00',title+'\r\nContinuação');
  const pending=page.waitForEvent('download');
  await page.locator('#live-calendar').press('Enter');
  const file=await pending;
  expect(file.suggestedFilename()).toBe('universo-gt-live.ics');
  const data=await readFile(await file.path(),'utf8');
  expect(data).toContain('\r\n ');
  expect(data).not.toContain('\uFFFD');
  for(const line of data.split('\r\n'))expect(Buffer.byteLength(line,'utf8')).toBeLessThanOrEqual(75);
  const unfolded=data.replace(/\r\n[ \t]/g,'').split('\r\n');
  const escaped=title.replace(/[\\,;]/g,c=>'\\'+c);
  expect(unfolded).toContain('SUMMARY:'+escaped+'\\nContinuação');
  expect(unfolded).toContain('DTSTART:20261208T183000Z');
  expect(unfolded).toContain('URL:https://gabrielteodoro7.github.io/meu-site/#aovivo');
  expect(unfolded).not.toContain('Continuação');
});

test('an unavailable agenda is not presented as an unscheduled live',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('**/creator.json',route=>route.fulfill({status:503,body:'Unavailable'}));
  await page.goto('/#aovivo');
  await expect(page.locator('#live-status')).toHaveText('Agenda indisponível');
  await expect(page.locator('#live-status')).toHaveAttribute('data-live-phase','unavailable');
  const channel=page.locator('#live-links').getByRole('link',{name:'Abrir perfil oficial no TikTok'});
  await expect(channel).toBeVisible({timeout:2000});
  await expect(channel).toHaveAttribute('href',require('../creator.json').channels.tiktok);
  await channel.focus();
  await expect(channel).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await expect(page.locator('#live-calendar')).toBeHidden();
});

test('the live agenda and channel do not wait for the Resenha posts',async({page})=>{
  let unblock;
  const gate=new Promise(resolve=>{unblock=resolve});
  await page.route('**/posts.json',async route=>{
    await gate;
    await route.fulfill({json:[]});
  });
  try{
    await setAgenda(page,'2026-12-08T15:02:00-03:00');
    await expect(page.locator('#live-status')).toHaveText('Próxima live agendada');
    await expect(page.getByRole('link',{name:'Lives no TikTok'})).toBeVisible();
  }finally{unblock()}
});

test('agenda mantém o foco quando o botão do calendário expira',async({page})=>{
  await setAgenda(page,'2026-12-08T15:01:00-03:00');
  const button=page.getByRole('button',{name:'Adicionar ao calendário'});
  const channel=page.getByRole('link',{name:'Lives no TikTok'});
  await button.focus();
  await expect(button).toBeFocused();
  await page.clock.fastForward(61000);
  await expect(button).toBeHidden();
  await expect(channel).toBeFocused({timeout:1000});
});

test('agenda não rouba o foco se a pessoa está em outro controle ao expirar',async({page})=>{
  await setAgenda(page,'2026-12-08T15:01:00-03:00');
  const button=page.getByRole('button',{name:'Adicionar ao calendário'});
  const channel=page.getByRole('link',{name:'Lives no TikTok'});
  await expect(button).toBeVisible();
  const control=page.locator('#gt-bot');
  await control.focus();
  await expect(control).toBeFocused();
  await page.clock.fastForward(61000);
  await expect(button).toBeHidden();
  await expect(control).toBeFocused();
  await expect(channel).not.toBeFocused();
});

test('agenda sem canal usa o título como destino ao expirar',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.clock.install({time:new Date(now)});
  await page.route('**/creator.json',route=>route.fulfill({json:{
    channels:{},nextLive:{date:'2026-12-08T15:01:00-03:00'},videos:[]
  }}));
  await page.goto('/#aovivo');
  const button=page.getByRole('button',{name:'Adicionar ao calendário'});
  await button.focus();
  await expect(button).toBeFocused();
  await page.clock.fastForward(61000);
  await expect(page.locator('#next-live')).toBeFocused();
  await expect(button).toBeHidden();
});

for(const width of [320,1280]){
  test(`Ao Vivo stays still by default at ${width}px without hiding the official channel`,async({page})=>{
    await page.setViewportSize({width,height:720});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await setAgenda(page,'2026-12-08T15:02:00-03:00');
    await expect(page.locator('.live-screen-icon')).toHaveCSS('animation-name','none');
    const stage=page.locator('.live-stage');
    expect(await stage.evaluate(el=>getComputedStyle(el,'::after').content)).toBe('none');
    await expect(stage.getByRole('link',{name:'Lives no TikTok'})).toBeVisible();
    await expect(page.getByRole('button',{name:'Adicionar ao calendário'})).toBeVisible();
  });
}

test.describe('agenda em outro fuso',()=>{
  test.use({timezoneId:'Asia/Tokyo'});
  test('o horário de Brasília não muda antes nem depois de expirar',async({page})=>{
    await page.setViewportSize({width:320,height:640});
    await setAgenda(page,'2026-12-08T15:02:00-03:00');
    const time=page.locator('#next-live time');
    await expect(time).toHaveText(/8 de dez\. de 2026,?\s+15:02 \(Brasília\)/);
    await expect(time).toHaveAttribute('datetime','2026-12-08T18:02:00.000Z');
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name:'Adicionar ao calendário'}).press('Enter');
    const file=await pending;
    expect(await readFile(await file.path(),'utf8')).toContain('DTSTART:20261208T180200Z');
    const initial=await time.textContent();
    await page.clock.fastForward(125000);
    await expect(page.locator('#live-status')).toHaveText('Horário previsto passou');
    await expect(time).toHaveText(initial);
  });
});

test('Creator does not announce an undefined date while the agenda is still loading',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let release,requested;
  const blocked=new Promise(resolve=>release=resolve);
  const started=new Promise(resolve=>requested=resolve);
  await page.route('**/creator.json',async route=>{
    requested();
    await blocked;
    await route.fulfill({json:{channels:{},videos:[],nextLive:{
      title:'Transmissão de teste',date:new Date(Date.now()+3600000).toISOString()
    }}});
  });
  await page.goto('/#aovivo');
  await started;
  const area=page.locator('#aovivo');
  await expect(area.getByRole('status',{name:'Agenda de lives',exact:true})).toHaveText('Consultando agenda…',{timeout:1200});
  await expect(area.locator('#next-live')).not.toHaveText('A definir');
  await expect(area.getByRole('button',{name:'Adicionar ao calendário'})).toBeHidden();
  release();
  await expect(area.getByRole('status',{name:'Agenda de lives',exact:true})).toHaveText('Próxima live agendada');
  await expect(area.getByRole('heading',{name:'Transmissão de teste'})).toBeVisible();
  await expect(area.getByRole('button',{name:'Adicionar ao calendário'})).toBeVisible();
});

test('calendar code is loaded only on request and recovers on a second click',async({page})=>{
  let tries=0;
  await page.route('**/calendar-export.js?*',route=>{
    tries++;
    return tries===1?route.fulfill({status:503}):route.continue();
  });
  await setAgenda(page,'2026-12-08T15:30:00-03:00');
  const button=page.getByRole('button',{name:'Adicionar ao calendário'});
  await expect(button).toBeVisible();
  expect(tries).toBe(0);
  await button.press('Enter');
  await expect(page.locator('#calendar-feedback')).toBeVisible();
  await expect(button).toBeFocused();
  const pending=page.waitForEvent('download');
  await button.press('Enter');
  const file=await pending;
  expect(file.suggestedFilename()).toBe('universo-gt-live.ics');
  expect(tries).toBe(2);
  await expect(page.locator('#calendar-feedback')).toBeHidden();
});

test('calendar code returning after the event expires does not download',async({page})=>{
  let started,release,downloaded=false;
  const request=new Promise(resolve=>started=resolve);
  const hold=new Promise(resolve=>release=resolve);
  page.on('download',()=>{downloaded=true;});
  await page.route('**/calendar-export.js?*',async route=>{
    started();
    await hold;
    await route.continue();
  });
  try{
    await setAgenda(page,'2026-12-08T15:01:00-03:00');
    await page.locator('#live-calendar').press('Enter');
    await request;
    await page.clock.fastForward(61000);
    await expect(page.locator('#live-calendar')).toBeHidden();
    release();
    await expect(page.locator('#live-calendar')).not.toHaveAttribute('aria-busy','true');
    expect(downloaded).toBe(false);
    await expect(page.getByRole('link',{name:'Lives no TikTok'})).toBeFocused();
  }finally{release();}
});

test('a página volta do histórico sem oferecer calendário de um horário já passado',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await setAgenda(page,'2026-12-08T15:30:00-03:00');
  const status=page.locator('#live-status');
  const calendar=page.getByRole('button',{name:'Adicionar ao calendário'});
  await expect(status).toHaveText('Próxima live agendada');
  await expect(calendar).toBeVisible();
  await page.clock.setSystemTime(new Date('2026-12-08T18:31:00Z'));
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await expect(status).toHaveText('Horário previsto passou',{timeout:1600});
  await expect(calendar).toBeHidden();
  await expect(page.locator('#live-countdown')).toContainText('não confirma');
});

for(const width of [320,390,1280])test('agenda entra no último minuto sem esperar outro ciclo de 30 segundos em '+width,async({page})=>{
  await page.setViewportSize({width,height:740});
  await setAgenda(page,'2026-12-08T18:01:12Z');
  await page.clock.pauseAt(new Date('2026-12-08T18:00:05Z'));
  const countdown=page.locator('#live-countdown');
  await expect(countdown).toContainText('2min');
  await page.clock.fastForward(14000);
  await expect(countdown).toHaveText('Falta menos de 1 minuto.',{timeout:1500});
  await expect(page.locator('#live-calendar')).toBeVisible();
  await page.clock.fastForward(60000);
  await expect(page.locator('#live-status')).toHaveText('Horário previsto passou');
  await expect(page.locator('#live-calendar')).toBeHidden();
});

for(const [width,date] of [[320,'2099-02-29T21:00-03:00'],[390,'2099-04-31T10:00:00Z'],[1280,'2099-01-10T24:00:00Z']]){
  test('Agenda e painel não remanejam datas impossíveis em '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[],nextLive:{date}}}));
    await page.goto('/');
    await expect(page.locator('#live-status')).toHaveText('Agenda a definir',{timeout:2500});
    await expect(page.locator('#live-calendar')).toBeHidden();
    await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).click();
    await page.getByText('Painel GT',{exact:true}).click();
    await expect(page.locator('#gt-brief')).toContainText('Sem horário futuro anunciado.');
  });
}
test('agenda aceita dia bissexto com mudança de data em UTC',async({page})=>{
  await setAgenda(page,'2028-02-29T23:30-03:00');
  await expect(page.locator('#next-live time')).toHaveAttribute('datetime','2028-03-01T02:30:00.000Z');
});

for(const width of [320,390,1280])test('calendário focado fora da tela não puxa a página ao expirar em '+width,async({page})=>{
  await page.setViewportSize({width,height:640});
  await setAgenda(page,'2026-12-08T15:01:00-03:00',undefined,'/');
  await page.waitForLoadState("networkidle");
  // Medir o destino, não um quadro intermediário da rolagem suave.
  await page.addStyleTag({content:"html,body{scroll-behavior:auto!important}"});
  const button=page.locator('#live-calendar');
  await button.focus();
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await expect(button).not.toBeInViewport();
  await expect(button).toBeFocused();
  await page.clock.fastForward(61000);
  await expect(button).toBeHidden();
  await expect(page.locator('#live-links a').first()).toBeFocused();
  expect(await page.evaluate(()=>Math.abs(window.scrollY))).toBeLessThanOrEqual(2);
});
