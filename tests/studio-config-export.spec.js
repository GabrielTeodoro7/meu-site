const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');

test.use({ timezoneId: 'America/Sao_Paulo' });

test('Studio exports validated channel and schedule changes without a token or remote write', async ({page}) => {
  const external = [];
  await page.route('https://api.github.com/**', route => {
    external.push(route.request().url());
    return route.abort();
  });
  const videos = [{title:'Vídeo de teste',url:'https://youtu.be/abc123DEF45'}];
  await page.route('**/creator.json', route => route.fulfill({
    json: {videos, nextLive:null, channels:{tiktok:'https://www.tiktok.com/@antes'}}
  }));
  await page.goto('/admin.html');
  const downloadButton = page.getByRole('button',{name:'Baixar configuração JSON'});
  await expect(downloadButton).toBeEnabled();
  await page.locator('#cfg-tiktok').fill('https://www.tiktok.com/@depois');
  await page.locator('#cfg-live-title').fill('Live de teste');
  await page.locator('#cfg-live-date').fill('2026-12-16T19:00');
  const [download] = await Promise.all([page.waitForEvent('download'), downloadButton.click()]);
  expect(download.suggestedFilename()).toBe('creator.json');
  const result = JSON.parse(await fs.readFile(await download.path(),'utf8'));
  expect(result.videos).toEqual(videos);
  expect(result.channels.tiktok).toBe('https://www.tiktok.com/@depois');
  expect(result.nextLive).toEqual({date:'2026-12-16T22:00:00.000Z',title:'Live de teste'});
  expect(result).not.toHaveProperty('token');
  expect(external).toEqual([]);
  await expect(page.locator('#cfg-status')).toContainText('Nada foi publicado.');
});

test('Studio refuses to export a channel on a different host', async ({page}) => {
  let downloads = 0;
  page.on('download', () => downloads++);
  await page.goto('/admin.html');
  const download = page.getByRole('button',{name:'Baixar configuração JSON'});
  await expect(download).toBeEnabled();
  await page.locator('#cfg-tiktok').fill('https://example.invalid/usuario');
  await download.click();
  await expect(page.locator('#cfg-status')).toHaveText('Link inválido de tiktok');
  expect(downloads).toBe(0);
});

test.describe('Admin device outside Brazil',()=>{
  test.use({timezoneId:'America/Los_Angeles'});

  test('Studio shows and saves Brasília time regardless of device timezone',async({page})=>{
    let apiCalls=0;
    await page.route('https://api.github.com/**',route=>{apiCalls++;return route.abort();});
    await page.route('**/creator.json',route=>route.fulfill({json:{
      channels:{},videos:[],nextLive:{date:'2026-12-16T22:00:00.000Z',title:'Live de teste'}
    }}));
    await page.goto('/admin.html');
    const date=page.locator('#cfg-live-date');
    await expect(date).toHaveValue('2026-12-16T19:00',{timeout:1500});
    await expect(date).toHaveAccessibleName(/Brasília/);
    await date.fill('2026-12-16T23:45');
    const file=page.waitForEvent('download');
    await page.getByRole('button',{name:'Baixar configuração JSON'}).click();
    const result=JSON.parse(await fs.readFile(await (await file).path(),'utf8'));
    expect(result.nextLive.date).toBe('2026-12-17T02:45:00.000Z');
    expect(apiCalls).toBe(0);
  });
});

test('Studio rejects skipped or repeated Brasília hours rather than guessing an offset',async({page})=>{
  let downloads=0;
  page.on('download',()=>downloads++);
  await page.route('**/creator.json',route=>route.fulfill({json:{channels:{},videos:[],nextLive:null}}));
  await page.goto('/admin.html');
  const download=page.getByRole('button',{name:'Baixar configuração JSON'});
  await expect(download).toBeEnabled();
  for(const local of ['2018-11-04T00:30','2019-02-16T23:30']){
    await page.locator('#cfg-live-date').fill(local);
    await download.click();
    await expect(page.locator('#cfg-status')).toContainText('inválido ou ambíguo em Brasília');
  }
  expect(downloads).toBe(0);
});

test('Studio retries loading the public config without losing a post draft or using GitHub',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let reads=0,github=0,unblock;
  const release=new Promise(resolve=>{unblock=resolve});
  await page.route('https://api.github.com/**',route=>{github++;return route.abort()});
  await page.route('**/creator.json',async route=>{
    reads++;
    if(reads===1)return route.fulfill({status:503,body:'Unavailable'});
    await release;
    return route.fulfill({json:{channels:{tiktok:'https://www.tiktok.com/@teste'},videos:[],nextLive:null}});
  });
  await page.goto('/admin.html');
  const retry=page.getByRole('button',{name:'Tentar carregar configuração novamente'});
  const download=page.getByRole('button',{name:'Baixar configuração JSON'});
  const status=page.locator('#cfg-status'), channel=page.locator('#cfg-tiktok');
  await expect(retry).toBeVisible();
  await expect(channel).toBeDisabled();
  await expect(download).toBeDisabled();
  await page.locator('#title').fill('Rascunho local de teste');
  try{
    await retry.press('Enter');
    await expect(retry).toHaveAttribute('aria-disabled','true');
    await expect(status).toContainText('Carregando');
    await retry.press('Enter');
    await expect.poll(()=>reads).toBe(2);
  }finally{unblock()}
  await expect(retry).toBeHidden();
  await expect(page.locator('#cfg-kick')).toBeFocused();
  await expect(download).toBeEnabled();
  await expect(channel).toHaveValue('https://www.tiktok.com/@teste');
  await expect(page.locator('#title')).toHaveValue('Rascunho local de teste');
  expect(reads).toBe(2);
  expect(github).toBe(0);
});

test('Studio does not silently discard a live title when no time was entered',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let count=0;
  page.on('download',()=>count++);
  await page.route('https://api.github.com/**',route=>route.abort());
  await page.route('**/creator.json',route=>route.fulfill({json:{channels:{},videos:[],nextLive:null}}));
  await page.goto('/admin.html');
  const title=page.locator('#cfg-live-title');
  const time=page.locator('#cfg-live-date');
  const exportButton=page.getByRole('button',{name:'Baixar configuração JSON'});
  await expect(exportButton).toBeEnabled();
  await title.fill('Live de teste');
  await exportButton.press('Enter');
  await expect(page.locator('#cfg-status')).toContainText('Informe o horário em Brasília',{timeout:1200});
  await expect(time).toBeFocused();
  await expect(title).toHaveValue('Live de teste');
  expect(count).toBe(0);
  await time.fill('2026-12-16T19:00');
  const file=page.waitForEvent('download');
  await exportButton.press('Enter');
  const result=JSON.parse(await fs.readFile(await (await file).path(),'utf8'));
  expect(result.nextLive).toEqual({date:'2026-12-16T22:00:00.000Z',title:'Live de teste'});
  await title.fill('');
  await time.fill('');
  const cleared=page.waitForEvent('download');
  await exportButton.press('Enter');
  expect(JSON.parse(await fs.readFile(await (await cleared).path(),'utf8')).nextLive).toBeNull();
});

test('Studio recovers stalled settings without touching the open post draft',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.clock.install();
  let reads=0,github=0,unblock,requested;
  const first=new Promise(resolve=>requested=resolve);
  const pending=new Promise(resolve=>unblock=resolve);
  await page.route('https://api.github.com/**',route=>{github++;return route.abort();});
  await page.route('**/creator.json',async route=>{
    if(++reads===1){
      requested();
      await pending;
      await route.abort().catch(()=>{});
      return;
    }
    await route.fulfill({json:{channels:{tiktok:'https://www.tiktok.com/@teste'},videos:[],nextLive:null}});
  });
  try{
    await page.goto('/admin.html');
    await first;
    const draft=page.locator('#title');
    const status=page.locator('#cfg-status');
    const retry=page.getByRole('button',{name:'Tentar carregar configuração novamente'});
    const download=page.getByRole('button',{name:'Baixar configuração JSON'});
    await draft.fill('Rascunho que não deve mudar');
    await expect(status).toContainText('Carregando');
    await expect(download).toBeDisabled();
    await page.clock.fastForward(11000);
    await expect(status).toContainText('Não foi possível carregar',{timeout:1800});
    await expect(draft).toBeFocused();
    await retry.press('Enter');
    await expect(status).toHaveText('Configurações carregadas.');
    await expect(retry).toBeHidden();
    await expect(page.locator('#cfg-kick')).toBeFocused();
    await expect(page.locator('#cfg-tiktok')).toHaveValue('https://www.tiktok.com/@teste');
    await expect(download).toBeEnabled();
    await expect(draft).toHaveValue('Rascunho que não deve mudar');
    expect(reads).toBe(2);
    expect(github).toBe(0);
  }finally{unblock();}
});
