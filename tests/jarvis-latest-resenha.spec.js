const { test, expect } = require('@playwright/test');

test('JARVIS identifies the latest dated post and navigates to its heading', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.route('**/posts.json', route => route.fulfill({ json: [
    { title:'Mais antiga', date:'2026-12-01', category:'resenha', text:'Teste local.' },
    { title:'Mais recente', date:'2026-12-09', category:'resenha', text:'Teste local.' },
    { title:'Data impossível', date:'2026-02-31', category:'resenha', text:'Teste local.' },
    { title:'Data impossível futura', date:'2027-02-29', category:'resenha', text:'Teste local.' },
    { title:'Sem data', category:'resenha', text:'Teste local.' },
  ] }));
  await page.goto('/');
  const title = page.locator('#creator-posts').getByRole('heading',{ name:'Mais recente' });
  await expect(title).toBeVisible();
  await page.getByRole('button',{ name:'Conversar com J.A.R.V.I.S.' }).press('Enter');
  const dialog = page.getByRole('dialog',{ name:'J.A.R.V.I.S.' });
  const input = dialog.getByLabel('Sua pergunta');
  await dialog.getByText('Painel GT',{exact:true}).click();
  await expect(dialog.getByText('No feed: Mais recente',{exact:false})).toBeVisible();
  await input.fill('Resenha');
  await input.press('Enter');
  await input.fill('E a última?');
  await input.press('Enter');
  await expect(dialog.getByText(/publicação mais recente .*Mais recente/)).toBeVisible();
  await dialog.getByRole('link',{ name:'Ler a publicação' }).press('Enter');
  await expect(page).toHaveURL(/#resenha-2026-12-09-mais-recente$/);
  await expect(title).toBeFocused();
});

test('JARVIS does not present an undated post as the latest', async ({ page }) => {
  await page.route('**/posts.json', route => route.fulfill({ json: [
    { title:'Sem data', category:'resenha', text:'Teste local.' },
  ] }));
  await page.goto('/');
  await expect(page.locator('#creator-posts').getByRole('heading',{ name:'Sem data' })).toBeVisible();
  await page.getByRole('button',{ name:'Conversar com J.A.R.V.I.S.' }).click();
  const dialog = page.getByRole('dialog',{ name:'J.A.R.V.I.S.' });
  const input = dialog.getByLabel('Sua pergunta');
  await input.fill('Qual a última publicação?');
  await input.press('Enter');
  await expect(dialog.getByText(/Ainda não consegui confirmar qual é a publicação mais recente/)).toBeVisible();
  await expect(dialog.getByRole('link',{ name:'Ler a publicação' })).toHaveCount(0);
  await expect(dialog.locator('#gt-chat-log').getByRole('link',{ name:'Abrir a Resenha' })).toHaveAttribute('href','#resenha');
});
