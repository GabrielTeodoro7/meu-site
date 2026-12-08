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
