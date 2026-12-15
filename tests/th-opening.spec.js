const { test, expect } = require('@playwright/test');

test('official TH opening is opt-in and linked from mobile Creator', async ({ page }) => {
  await page.setViewportSize({width:320,height:700});
  await page.route('https://**/*', route=>route.abort());
  const clips=[];
  page.on('request',r=>{if(new URL(r.url()).pathname.endsWith('/th-breu-abertura.mp4'))clips.push(r.url());});
  await page.goto('/#aovivo');
  const link=page.locator('#aovivo').getByRole('link',{name:'Ver vinheta de abertura'});
  await expect(link).toBeVisible();
  expect(clips).toEqual([]);
  await link.press('Enter');
  await expect(page.getByRole('heading',{name:'TH vs. Breu'})).toBeVisible();
  const video=page.locator('video');
  await expect(video).toHaveAttribute('preload','none');
  await expect(video).toHaveAttribute('playsinline','');
  await expect(video).toHaveAttribute('controls','');
  await expect(video).not.toHaveAttribute('autoplay','');
  expect(await video.evaluate(el=>el.paused)).toBe(true);
  expect(clips).toEqual([]);
  await expect(video.locator('source')).toHaveAttribute('src','th-breu-abertura.mp4');
  await expect(video.locator('track')).toHaveAttribute('srclang','pt-BR');
  const box=await video.boundingBox();
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  await page.getByRole('link',{name:'Voltar para Ao vivo'}).press('Enter');
  await expect(page).toHaveURL(/#aovivo$/);
});
