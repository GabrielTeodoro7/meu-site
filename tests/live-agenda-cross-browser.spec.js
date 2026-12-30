const {test,expect}=require('@playwright/test');
const {readFile}=require('node:fs/promises');

const channels={
  kick:'https://kick.com/souoth',
  youtube:'https://www.youtube.com/@ugabrielteodoro',
  instagram:'https://www.instagram.com/ugabrielteodoro',
  tiktok:'https://www.tiktok.com/@ugabrielteodoro'
};
const agenda=date=>({channels,videos:[],nextLive:{date,title:'Resenha de teste'}});

test.beforeEach(async({page})=>{
  await page.setViewportSize({width:390,height:844});
  // These checks exercise the agenda, not WebGL or the external player.
  await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
  await page.route('https://player.kick.com/**',route=>route.abort());
});

test('O link direto Ao vivo mantém a navegação pelo teclado quando a agenda vence',async({page})=>{
  let release;
  const ready=new Promise(resolve=>release=resolve);
  await page.route('**/creator.json',async route=>{
    await ready;
    await route.fulfill({json:agenda(new Date(Date.now()+6500).toISOString())});
  });
  try{
    await page.goto('/#aovivo');
    const section=page.locator('#aovivo');
    const calendar=section.getByRole('button',{name:'Adicionar ao calendário'});
    const status=section.locator('#live-status');
    const kick=section.getByRole('link',{name:/^Assistir na KICK/});
    await section.focus();
    await page.keyboard.press('Tab');
    await expect(kick).toBeFocused();
    release();
    await expect(status).toHaveText('Próxima live agendada');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(calendar).toBeFocused();
    // Real time keeps WebKit's initial fragment resolution independent of the timer.
    await expect(status).toHaveText('Horário previsto passou',{timeout:10000});
    await expect(calendar).toBeHidden();
    await expect(kick).toBeFocused();
    await expect(section.locator('#live-countdown')).toContainText('não confirma se a transmissão começou');
  }finally{release();}
});

test('Retomar a agenda restaura seus controles e permite baixar um calendário válido',async({page})=>{
  const date=new Date(Date.now()+600000).toISOString();
  let requests=0;
  await page.route('**/creator.json',route=>++requests===1
    ?route.fulfill({status:503})
    :route.fulfill({json:agenda(date)}));
  await page.goto('/');
  const section=page.locator('#aovivo');
  const status=section.locator('#live-status');
  await expect(status).toHaveText('Agenda indisponível');
  const retry=section.getByRole('button',{name:'Tentar carregar agenda e canais novamente'});
  await expect(retry).toBeVisible();
  await retry.press('Enter');
  await expect(status).toHaveText('Próxima live agendada');
  await expect(retry).toHaveCount(0);
  await expect(section.getByRole('link',{name:/^Assistir na KICK/})).toBeFocused();
  const calendar=section.getByRole('button',{name:'Adicionar ao calendário'});
  const filePromise=page.waitForEvent('download');
  await calendar.press('Enter');
  const file=await filePromise;
  expect(file.suggestedFilename()).toBe('universo-gt-live.ics');
  const contents=await readFile(await file.path(),'utf8');
  expect(contents).toContain('DTSTART:'+date.replace(/[-:]/g,'').replace(/\.\d{3}/,'')+'\r\n');
  expect(contents).toContain('SUMMARY:Resenha de teste\r\n');
});

for(const [zone,width,hour,day] of [
  ['Asia/Tokyo',320,'03:02',9],
  ['America/Manaus',390,'14:02',8],
  ['America/Sao_Paulo',1280,null,8]
])test.describe('Horário do visitante em '+zone,()=>{
  test.use({timezoneId:zone});
  test('a agenda mostra a data local só quando difere de Brasília',async({page})=>{
    await page.setViewportSize({width,height:740});
    await page.clock.install({time:new Date('2026-12-08T18:00:00Z')});
    await page.route('**/creator.json',r=>r.fulfill({json:agenda('2026-12-08T15:02:00-03:00')}));
    await page.goto('/#aovivo');
    const heading=page.locator('#next-live');
    await expect(heading.locator('time')).toHaveAttribute('datetime','2026-12-08T18:02:00.000Z');
    await expect(heading).toContainText('15:02 (Brasília)');
    const local=heading.locator('small');
    if(hour){
      await expect(local).toContainText('Seu horário: '+day+' de dez');
      await expect(local).toContainText(hour);
    }else await expect(local).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator('#live-calendar')).toBeVisible();
  });
});

test.describe('Agenda no guia local',()=>{
  test.use({timezoneId:'Asia/Tokyo'});
  test('JARVIS deixa de anunciar um horário vencido com o painel aberto',async({page})=>{
    await page.setViewportSize({width:320,height:680});
    await page.clock.install({time:new Date('2026-12-08T18:00:00Z')});
    await page.route('**/creator.json',r=>r.fulfill({json:agenda('2026-12-08T15:02:00-03:00')}));
    await page.goto('/');
    await page.locator('#gt-bot').press('Enter');
    const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
    await dialog.getByText('Painel GT',{exact:true}).click();
    const item=dialog.locator('li').filter({hasText:'Próximo horário previsto:'});
    await expect(item).toContainText('15:02 (Brasília)');
    await expect(item).toContainText(/Seu horário: 09\/12\/(?:20)?26,?\s+03:02/);
    await page.clock.fastForward(125000);
    await expect(item).toHaveCount(0,{timeout:1600});
    await expect(dialog.getByText(/Sem horário futuro anunciado/)).toBeVisible();
    const input=dialog.getByLabel('Sua pergunta');
    await input.fill('Quando é a próxima live?');
    await input.press('Enter');
    await expect(dialog.locator('#gt-chat-log p').last()).toContainText('Sem horário futuro anunciado.');
  });
});
