const { test, expect } = require('@playwright/test');

test('JARVIS identifies the latest dated post and navigates to its heading', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.route('**/posts.json', route => route.fulfill({ json: [
    { title:'Mais antiga', date:'2026-12-01', category:'resenha', text:'Teste local.' },
    { title:'Mais recente', date:'2026-12-09', category:'resenha', text:'Teste local.' },
    { title:'Sem data', category:'resenha', text:'Teste local.' },
  ] }));
  await page.goto('/');
  const title = page.locator('#creator-posts').getByRole('heading',{ name:'Mais recente' });
  await expect(title).toBeVisible();
  await page.getByRole('button',{ name:'Conversar com J.A.R.V.I.S.' }).press('Enter');
  const dialog = page.getByRole('dialog',{ name:'J.A.R.V.I.S.' });
  const input = dialog.getByLabel('Sua pergunta');
  await input.fill('Qual a última publicação?');
  await input.press('Enter');
  await expect(dialog.getByText(/publicação mais recente .*Mais recente/)).toBeVisible();
  await dialog.getByRole('link',{ name:'Ler a publicação' }).press('Enter');
  await expect(page).toHaveURL(/#resenha-2026-12-09-mais-recente$/);
  await expect(title).toBeFocused();
});
