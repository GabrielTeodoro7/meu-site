const { test, expect } = require('@playwright/test');

test('a real video entry only contacts YouTube after an explicit play action', async ({ page, baseURL }) => {
  const external = [];
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', async route => {
    const request = new URL(route.request().url());
    if (request.origin === new URL(baseURL).origin) {
      if (request.pathname.endsWith('/creator.json')) {
        return route.fulfill({ json: { videos: [{
          title: 'Clipe de teste', category: 'games', url: 'https://www.youtube.com/watch?v=abc123DEF45'
        }] } });
      }
      return route.continue();
    }
    external.push(request.href);
    if (request.hostname === 'www.youtube-nocookie.com') {
      return route.fulfill({ contentType: 'text/html', body: '<main>Player de teste</main>' });
    }
    return route.abort();
  });
  await page.goto('/#conteudo');
  const cover = page.getByRole('button', { name: 'Assistir Clipe de teste' });
  await expect(cover).toBeVisible();
  await cover.scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(external, 'no external thumbnail before play').toEqual([]);
  await expect(page.locator('iframe')).toHaveCount(0);

  await cover.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Clipe de teste' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription('Player externo carregado apenas quando você escolhe assistir.');
  await expect(dialog.frameLocator('iframe').getByText('Player de teste')).toBeVisible();
  expect(external).toEqual(['https://www.youtube-nocookie.com/embed/abc123DEF45?autoplay=1&rel=0']);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(cover).toBeFocused();
});


test('the external link remains reachable when the embedded player does not load',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.route('https://**/*',route=>route.abort());
  await page.route('**/creator.json',route=>route.fulfill({json:{videos:[
    {title:'Clipe de teste',category:'games',url:'https://youtu.be/abc123DEF45?t=10'}
  ]}}));
  await page.goto('/#conteudo');
  const cover=page.getByRole('button',{name:'Assistir Clipe de teste'});
  await cover.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Clipe de teste'});
  const external=dialog.getByRole('link',{name:'Abrir no YouTube'});
  await expect(external).toBeVisible();
  await expect(external).toHaveAttribute('href','https://www.youtube.com/watch?v=abc123DEF45');
  await expect(external).toHaveAttribute('target','_blank');
  await expect(external).toHaveAttribute('rel',/noopener/);
  await expect.poll(async()=>Math.round((await external.boundingBox()).height)).toBeGreaterThanOrEqual(44);
  await expect(dialog.getByRole('button',{name:'Fechar'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(external).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(external).toHaveCount(0);
  await expect(cover).toBeFocused();
});
