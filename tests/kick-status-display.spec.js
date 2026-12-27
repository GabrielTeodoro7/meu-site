const {test,expect}=require('@playwright/test');
const endpoint='https://status.example.invalid/api/v1/kick/status';
const indicator=page=>page.locator('#live-description');
async function enableStatus(page){
  await page.route('**/creator-cut.js?*',async route=>{
    const response=await route.fetch();
    const source=await response.text();
    expect(source).toContain('const kickStatusEndpoint=null;');
    await route.fulfill({response,body:source.replace('const kickStatusEndpoint=null;',`const kickStatusEndpoint=${JSON.stringify(endpoint)};`)});
  });
}
test.beforeEach(async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://player.kick.com/**',r=>r.fulfill({contentType:'text/html',body:'<title>Player fixture</title>'}));
});
test('KICK status remains off by default, with the official link and agenda intact',async({page})=>{
  const requests=[];
  page.on('request',r=>requests.push(r.url()));
  await page.goto('/#aovivo');
  await indicator(page).scrollIntoViewIfNeeded();
  await expect(page.getByRole('link',{name:/Assistir na KICK/})).toHaveAttribute('href','https://kick.com/souoth');
  await expect(page.locator('#aovivo iframe')).toBeAttached();
  await expect(indicator(page)).toHaveText('Confira o status no canal da KICK.');
  expect(requests.some(x=>/kick-status-display|\/api\/v1\/kick\/status/.test(x))).toBe(false);
});
test('enabled KICK status expires, handles failure, and never changes the agenda or player',async({page,baseURL})=>{
  const now=new Date('2026-12-25T13:30:00.000Z');
  await page.clock.install({time:now});
  await enableStatus(page);
  const checked=ms=>new Date(+now+ms).toISOString();
  let hits=0;
  await page.route(endpoint,route=>{
    const headers={'Access-Control-Allow-Origin':new URL(baseURL).origin};
    ++hits;
    if(hits===1)return route.fulfill({headers,json:{status:'live',checkedAt:checked(-58_000)}});
    if(hits===2)return route.fulfill({headers,status:503,json:{status:'unknown',checkedAt:null}});
    if(hits===3)return route.fulfill({headers,json:{status:'live',checkedAt:checked(-70_000)}});
    return route.fulfill({headers,json:{status:'offline',checkedAt:checked(32_000)}});
  });
  await page.goto('/#aovivo');
  await indicator(page).scrollIntoViewIfNeeded();
  await expect(indicator(page)).toHaveText('TH ao vivo na KICK');
  const agenda=await page.locator('#live-status').innerText();
  await page.clock.runFor(2_100);
  await expect(indicator(page)).toHaveText('Status da KICK indisponível. Confira o canal.');
  await expect.poll(()=>hits).toBe(2);
  await page.clock.runFor(15_100);
  await expect.poll(()=>hits).toBe(3);
  await expect(indicator(page)).not.toHaveText('TH ao vivo na KICK');
  await page.clock.runFor(15_100);
  await expect(indicator(page)).toHaveText('TH não está ao vivo na KICK');
  await expect(page.locator('#live-status')).toHaveText(agenda);
  await expect(page.locator('#aovivo iframe')).toBeAttached();
});

test('the page must confirm status again when restored from browser history',async({page,baseURL})=>{
  const now=new Date('2026-12-25T13:30:00.000Z');
  await page.clock.install({time:now});
  await enableStatus(page);
  let hits=0, release;
  const waiting=new Promise(resolve=>{release=resolve;});
  await page.route(endpoint,async route=>{
    const headers={'Access-Control-Allow-Origin':new URL(baseURL).origin};
    const first=++hits===1;
    if(!first)await waiting;
    return route.fulfill({headers,json:{status:first?'live':'offline',checkedAt:new Date(+now+(first?0:5000)).toISOString()}});
  });
  const badge=indicator(page);
  try{
    await page.goto('/#aovivo');
    await badge.scrollIntoViewIfNeeded();
    await expect(badge).toHaveText('TH ao vivo na KICK');
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
    await expect(badge).toHaveText('Status da KICK indisponível. Confira o canal.');
    await page.clock.runFor(5000);
    expect(hits).toBe(1);
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    await expect.poll(()=>hits).toBe(2);
    await expect(badge).toHaveText('Status da KICK indisponível. Confira o canal.');
    release();
    await expect(badge).toHaveText('TH não está ao vivo na KICK');
  }finally{release();}
});
