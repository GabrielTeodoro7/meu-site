const { test, expect } = require('@playwright/test');

for (const width of [320, 1280]) {
  test.describe('Creator navigation at ' + width + ' px', () => {
    test.use({ viewport: { width, height: 800 }, javaScriptEnabled: false });
    test('six visible native routes fit the viewport and work by keyboard', async ({ page }) => {
      await page.goto('/');
      const map = page.getByRole('navigation', { name: 'O que tem por aqui' });
      const routes = map.getByRole('link');
      await expect(routes).toHaveCount(6);
      expect(await routes.evaluateAll(links => links.every(link => {
        const rect = link.getBoundingClientRect();
        return rect.left >= 0 && rect.right <= document.documentElement.clientWidth &&
          rect.height >= 44 && document.querySelector(link.hash);
      }))).toBe(true);
      await map.getByRole('link', { name: /Arcade/ }).focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#gt-arcade$/);
      await expect(page.getByRole('heading', { name: 'Arcade do Universo GT' })).toBeInViewport();
    });
  });
}


test('section headings have no copy buttons; direct links and general Share still work', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#resenha');
  expect(await page.locator('#resenha h2').textContent()).toBe('Resenha.');
  await expect(page.getByRole('button',{name:/Copiar link da seção/i})).toHaveCount(0);
  await expect(page.getByRole('textbox',{name:/Endereço da seção/i})).toHaveCount(0);
  await expect(page.locator('#community-share')).toBeVisible();
  const map=page.getByRole('navigation',{name:'O que tem por aqui'});
  await expect(map.getByRole('link')).toHaveCount(6);
  await map.getByRole('link',{name:/Arcade/}).click();
  await expect(page).toHaveURL(/#gt-arcade$/);
  await expect(page.getByRole('heading',{name:'Arcade do Universo GT'})).toBeInViewport();
});

test('the mobile guide stays still, uses full rows and exposes the Catholic route', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const map=page.getByRole('navigation',{name:'O que tem por aqui'});
  const faith=map.getByRole('link',{name:/Fé católica/});
  await expect(map).toHaveCSS('animation-name','none');
  await expect(map.locator('ol')).toHaveCSS('grid-template-columns',/^\d+(?:\.\d+)?px$/);
  await expect(map.locator('.signal-code')).toHaveCount(0);
  await faith.hover();
  await expect(faith).toHaveCSS('transform','none');
  await faith.press('Enter');
  await expect(page).toHaveURL(/#fe$/);
});

for(const width of [320,1280]){
  test.describe(`Native Creator anchor focus at ${width}px`,()=>{
    test.use({ viewport:{width,height:800},javaScriptEnabled:false });
    test('keyboard reaches the destination before continuing into its controls',async({page})=>{
      await page.goto('/');
      const skip=page.getByRole('link',{name:'Pular para conteúdo'});
      await skip.press('Enter');
      await expect(page.getByRole('main')).toBeFocused();
      const map=page.getByRole('navigation',{name:'O que tem por aqui'});
      for(const route of await map.getByRole('link').all()){
        const target=await route.getAttribute('href');
        await route.press('Enter');
        await expect(page.locator(target)).toBeFocused();
        await expect(page.locator(target).getByRole('heading',{level:2})).toBeInViewport();
      }
      await page.keyboard.press('Tab');
      await expect(page.getByRole('navigation',{name:'Jogos do Arcade'}).getByRole('link').first()).toBeFocused();
    });
  });
}
