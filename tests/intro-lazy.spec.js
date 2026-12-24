const {test,expect}=require('@playwright/test');

for (const [path, motion, saved] of [
  ['/', 'no-preference', false],
  ['/', 'no-preference', true],
  ['/', 'reduce', true],
  ['/#aovivo', 'no-preference', true],
  ['/#gt-replay', 'no-preference', true]
]) {
  test(`Creator abre direto: ${path}, ${motion}, preferência antiga ${saved}`,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion:motion});
    if(saved)await page.addInitScript(()=>localStorage.setItem('gt-auto-intro','on'));
    await page.route('https://player.kick.com/**',route=>route.abort());
    const paths=[];
    page.on('request',r=>paths.push(new URL(r.url()).pathname));
    await page.goto(path,{waitUntil:'networkidle'});
    await expect(page.locator('.creator-hero h1')).toBeVisible();
    await expect(page.locator('#gt-intro,#gt-replay,#gt-auto-intro,#gt-intro-status')).toHaveCount(0);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(paths.filter(p=>/\/cinematic-intro\.(js|css)$/.test(p))).toEqual([]);
    if(path==='/#aovivo'){
      await expect(page.locator('#aovivo')).toBeInViewport();
      await expect(page.locator('#live-links a[href="https://kick.com/souoth"]')).toBeVisible();
    }
    if(motion==='reduce')await expect(page.locator('#anima')).toHaveText('Ligar animação');
  });
}
