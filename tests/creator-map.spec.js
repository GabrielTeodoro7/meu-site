const { test, expect } = require('@playwright/test');

for (const width of [320, 1280]) {
  test.describe('Creator signal map at ' + width + ' px', () => {
    test.use({ viewport: { width, height: 800 }, javaScriptEnabled: false });
    test('six visible native routes fit the viewport and work by keyboard', async ({ page }) => {
      await page.goto('/');
      const map = page.getByRole('navigation', { name: 'Sintonize seu próximo rolê.' });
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
      await expect(page.getByRole('heading', { name: 'Teste seu reflexo.' })).toBeInViewport();
    });
  });
}

test('a seção compartilha um link limpo por teclado no celular', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async value => { window.copiedSection = value; } }
  }));
  await page.goto('/?campaign=teste#gt-arcade');
  const arcade = page.locator('#gt-arcade');
  const copy = arcade.getByRole('button', { name: 'Copiar link da seção: Arcade' });
  await copy.focus();
  await page.keyboard.press('Enter');
  await expect(arcade.getByText('Link copiado.')).toBeVisible();
  expect(await page.evaluate(() => window.copiedSection)).toBe(new URL('/#gt-arcade', page.url()).href);
  await expect(page).toHaveURL(/\?campaign=teste#gt-arcade$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('a seção oferece endereço selecionado se a cópia estiver bloqueada', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async () => { throw Error('indisponível'); } }
  }));
  await page.goto('/#resenha');
  const section = page.locator('#resenha');
  await section.getByRole('button', { name: 'Copiar link da seção: Resenha' }).click();
  const field = section.getByRole('textbox', { name: 'Endereço da seção: Resenha' });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(new URL('/#resenha', page.url()).href);
  expect(await field.evaluate(el => el.selectionStart === 0 && el.selectionEnd === el.value.length)).toBe(true);
  await expect(section.getByText('Copie o endereço selecionado.')).toBeVisible();
});
