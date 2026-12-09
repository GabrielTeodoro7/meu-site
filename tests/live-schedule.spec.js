const {test,expect}=require('@playwright/test');
const {readFile}=require('node:fs/promises');

const now='2026-12-08T18:00:00Z';
async function setAgenda(page,date) {
  await page.clock.install({time:new Date(now)});
  await page.route('**/creator.json',route=>route.fulfill({json:{
    channels:{tiktok:'https://www.tiktok.com/@gabrielteoodoro'},
    nextLive:{date,title:'Live de teste'},
    videos:[]
  }}));
  await page.goto('/#aovivo');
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
    channels:{tiktok:'https://www.tiktok.com/@gabrielteoodoro',kick:'',twitch:'',youtube:''},nextLive:null,videos:[]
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
