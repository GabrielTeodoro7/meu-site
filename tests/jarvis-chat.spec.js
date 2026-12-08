const { test, expect } = require('@playwright/test');

test('mascot answers questions on mobile without sending them anywhere', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const external = [];
  const origin = new URL(baseURL).origin;
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  await page.goto('/');
  const mascot = page.getByRole('button', { name: 'Conversar com J.A.R.V.I.S.' });
  await mascot.focus();
  await mascot.press('Enter');
  const chat = page.getByRole('dialog', { name: 'J.A.R.V.I.S.' });
  await expect(chat).toBeVisible();
  expect(await chat.evaluate(el => el.getBoundingClientRect().width)).toBeLessThan(320);
  const input = chat.getByLabel('Sua pergunta');
  await input.fill('Onde vejo as transmissões?');
  await input.press('Enter');
  await expect(chat.getByRole('link', { name: 'Abrir Ao Vivo' })).toHaveAttribute('href', '#aovivo');
  await input.fill('<img src=x> você inventa previsão?');
  await input.press('Enter');
  await expect(chat.getByText('Ainda não sei responder isso.', { exact: false })).toBeVisible();
  await expect(chat.locator('img')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(chat).not.toBeVisible();
  await expect(mascot).toBeFocused();
  expect(external).toEqual([]);
});

test('speech uses only an explicitly requested local Portuguese voice and stops on close', async ({ page }) => {
  await page.addInitScript(() => {
    window.calls = [];
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices: () => [{ lang: 'pt-BR', localService: false }, { lang: 'pt-BR', localService: true }],
      speak: u => window.calls.push([u.text, u.voice.localService]),
      cancel: () => window.calls.push('stop'),
    } });
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Conversar com J.A.R.V.I.S.' }).click();
  await page.getByLabel('Sua pergunta').fill('Tem minigame?');
  await page.getByRole('button', { name: 'Enviar' }).click();
  expect(await page.evaluate(() => window.calls)).toEqual([]);
  await page.getByRole('button', { name: 'Ouvir resposta' }).click();
  expect(await page.evaluate(() => window.calls)).toEqual([['No Arcade você pode testar seu reflexo ou jogar Memória de Sinais.', true]]);
  await page.getByRole('button', { name: 'Fechar chat' }).click();
  await expect.poll(() => page.evaluate(() => window.calls.at(-1))).toBe('stop');
});

test('remote-only voices leave the conversation readable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices: () => [{ lang: 'pt-BR', localService: false }],
      speak: () => { throw new Error('A remote voice must not be requested'); },
    } });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Conversar com J.A.R.V.I.S.' }).click();
  await page.getByRole('button', { name: 'Ouvir resposta' }).click();
  await expect(page.getByText('Sem voz local em português neste aparelho.', { exact: false })).toBeVisible();
});
