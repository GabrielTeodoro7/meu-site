const {test,expect}=require('@playwright/test');

test('O rodapé do Modo Pro leva ao J.A.R.V.I.S. já aberto no Creator',async({page})=>{
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  await page.goto('/pro.html');
  const link=page.locator('footer').getByRole('link',{name:'Perguntar ao J.A.R.V.I.S.'});
  await expect(link).toHaveAttribute('href','index.html#gt-chat');
  await link.press('Enter');
  await expect(page).toHaveURL(/index\.html#gt-chat$/);
  await expect(page.locator('#gt-chat')).toBeVisible({timeout:10000});
});
