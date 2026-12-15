const { test, expect } = require('@playwright/test');

test('official TH opening is opt-in and linked from mobile Creator', async ({ page }) => {
  await page.setViewportSize({width:320,height:700});
  await page.route('https://**/*', route=>route.abort());
  const clips=[];
  page.on('request',r=>{if(/\/th-abertura\.(?:mp4|webm)$/.test(new URL(r.url()).pathname))clips.push(r.url());});
  await page.goto('/#aovivo');
  const link=page.locator('#aovivo').getByRole('link',{name:'Ver vinheta de abertura'});
  await expect(link).toBeVisible();
  expect(clips).toEqual([]);
  await link.press('Enter');
  await expect(page.getByRole('heading',{name:'Abertura da live'})).toBeVisible();
  const video=page.locator('video');
  await expect(video).toBeHidden();
  await expect(video).toHaveAttribute('preload','none');
  await expect(video).toHaveAttribute('playsinline','');
  await expect(video).toHaveAttribute('controls','');
  await expect(video).not.toHaveAttribute('autoplay','');
  expect(await video.evaluate(el=>el.paused)).toBe(true);
  expect(clips).toEqual([]);
  const request=page.waitForRequest(r=>/\/th-abertura\.(?:mp4|webm)$/.test(new URL(r.url()).pathname));
  await page.getByRole('button',{name:'Reproduzir vinheta'}).press('Enter');
  await request;
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute('src',/th-abertura\.(?:mp4|webm)$/);
  await expect(video).toBeFocused();
  await expect(video.locator('track')).toHaveAttribute('srclang','pt-BR');
  const box=await video.boundingBox();
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  await page.getByRole('link',{name:'Voltar para Ao vivo'}).press('Enter');
  await expect(page).toHaveURL(/#aovivo$/);
});


test('opening plays in browsers without AVC/AAC support', async ({ page }) => {
  await page.addInitScript(()=>{
    const supported=HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType=function(type){
      return type.includes('avc1')?'':supported.call(this,type);
    };
  });
  await page.goto('/media/abertura-th.html?v=3');
  const button=page.getByRole('button',{name:'Reproduzir vinheta'});
  await button.press('Enter');
  const player=page.locator('#opening');
  await expect(player).toHaveAttribute('src','th-abertura.webm');
  await expect.poll(()=>player.evaluate(v=>v.videoWidth)).toBe(1920);
  await expect.poll(()=>player.evaluate(v=>v.currentTime)).toBeGreaterThan(0.05);
  await expect(page.getByRole('link',{name:'Baixar a abertura'})).toHaveAttribute('href','th-abertura.mp4');
});

test('A vinheta chega ao encerramento, oferece replay e devolve o foco',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/media/abertura-th.html?v=3');
  const button=page.getByRole('button',{name:'Reproduzir vinheta'});
  const player=page.locator('#opening');
  await button.click();
  await expect.poll(()=>player.evaluate(v=>v.videoWidth)).toBe(1920);
  expect(await player.evaluate(v=>v.duration)).toBeCloseTo(12,1);
  await player.evaluate(v=>v.playbackRate=3);
  await expect(button).toBeVisible({timeout:12000});
  await expect(button).toBeFocused();
  await button.press('Enter');
  await expect.poll(()=>player.evaluate(v=>!v.paused && v.currentTime<3)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
});
