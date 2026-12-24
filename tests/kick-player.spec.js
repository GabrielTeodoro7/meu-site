const {test,expect}=require('@playwright/test');
for (const width of [320,1280]){
  test('official player is requested on approach, not at page load, '+width,async({page})=>{
    await page.setViewportSize({width,height:700});
    const requests=[];
    await page.route('https://player.kick.com/**',route=>{
      requests.push(route.request().url());
      return route.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'});
    });
    await page.goto('/',{waitUntil:'networkidle'});
    expect(requests).toEqual([]);
    await expect(page.locator('iframe')).toHaveCount(0);
    await page.locator('#aovivo').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    const frame=page.locator('#aovivo iframe');
    await expect(frame).toHaveAttribute('src','https://player.kick.com/souoth?autoplay=false&muted=true');
    await frame.scrollIntoViewIfNeeded();
    await expect(frame.contentFrame().getByText('Player de teste')).toBeVisible();
    await expect(frame).toHaveAttribute('referrerpolicy','no-referrer');
    await expect(page.getByRole('link',{name:'Abrir o canal na KICK'})).toHaveAttribute('href','https://kick.com/souoth');
    await expect(page.locator('#live-status')).toHaveText('Agenda a definir');
    expect(requests).toHaveLength(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}

test('direct Ao Vivo URL prepares the real KICK player without autoplay',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://player.kick.com/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<p>Player de teste</p>'}));
  await page.goto('/#aovivo');
  await expect(page.locator('#aovivo iframe')).toHaveAttribute('src',/autoplay=false&muted=true/);
});

test('passing through Ao Vivo on a menu jump does not move the clips heading offscreen',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'no-preference'});
  const requested=[];
  await page.route('https://player.kick.com/**',r=>{requested.push(r.request().url());return r.abort()});
  await page.goto('/');
  await page.locator('#creator-menu').press('Enter');
  await page.locator('#creator-nav').getByRole('link',{name:'Conteúdo',exact:true}).press('Enter');
  await expect(page.locator('#conteudo h2')).toBeFocused();
  await expect(page.locator('#conteudo h2')).toBeInViewport();
  await expect(page.locator('#aovivo iframe')).toHaveCount(0);
  expect(requested).toHaveLength(0);
});

test('a broken agenda does not disable the independent KICK player', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.route('**/creator.json', route => route.fulfill({status:503,body:'Unavailable'}));
  await page.route('https://player.kick.com/**', route =>
    route.fulfill({contentType:'text/html',body:'<p>Player de teste</p>'}));
  await page.goto('/');
  await expect(page.locator('#live-status')).toHaveText('Agenda indisponível');
  await expect(page.locator('#aovivo iframe')).toHaveCount(0);
  await page.locator('#aovivo').evaluate(el => el.scrollIntoView({block:'start',behavior:'instant'}));
  const frame = page.locator('#aovivo iframe');
  await expect(frame).toHaveAttribute('src','https://player.kick.com/souoth?autoplay=false&muted=true');
  await frame.scrollIntoViewIfNeeded();
  await expect(frame.contentFrame().getByText('Player de teste')).toBeVisible();
  await expect(page.locator('#live-status')).toHaveText('Agenda indisponível');
});
