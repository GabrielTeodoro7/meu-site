const { test, expect } = require('@playwright/test');

test('JARVIS opens the local saved list without an unrelated search hiding it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.route('**/posts.json', route => route.fulfill({ json: [
    { title: 'História guardada', category: 'resenha', text: 'Teste local.' },
    { title: 'Outra história', category: 'resenha', text: 'Teste local.' },
  ] }));
  await page.goto('/');
  const feed = page.locator('#creator-feed');
  await feed.getByRole('button', { name: 'Salvar: História guardada' }).press('Enter');
  const search = page.locator('#creator-search');
  await search.fill('inexistente');
  await expect(feed.getByText('Nada encontrado.')).toBeVisible();
  await page.getByRole('button', { name: 'Conversar com J.A.R.V.I.S.' }).press('Enter');
  const dialog = page.getByRole('dialog', { name: 'J.A.R.V.I.S.' });
  const input = dialog.getByLabel('Sua pergunta');
  await input.fill('Onde estão os meus favoritos?');
  await input.press('Enter');
  await dialog.getByRole('link', { name: 'Abrir meus salvos' }).press('Enter');
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/#conteudo$/);
  await expect(page.locator('#conteudo h2')).toBeFocused();
  await expect(page.locator('[data-filter=salvos]')).toHaveAttribute('aria-pressed', 'true');
  await expect(search).toHaveValue('');
  await expect(feed.getByRole('heading', { name: 'História guardada' })).toBeVisible();
  await expect(feed.getByRole('heading', { name: 'Outra história' })).toHaveCount(0);
});
