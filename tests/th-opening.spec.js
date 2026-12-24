const {test,expect}=require('@playwright/test');

for(const width of [320,1366]){
  test('A entrada do TH não carrega a vinheta retirada em '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.route('https://player.kick.com/**',r=>r.abort());
    const old=[];
    page.on('request',r=>{if(/breu|abertura-th\.html/i.test(new URL(r.url()).pathname))old.push(r.url())});
    await page.goto('/');
    await expect(page.locator('#aovivo')).toBeAttached();
    await expect(page.locator('a[href*="abertura-th"],a[href*="breu"]')).toHaveCount(0);
    await page.locator('#conteudo').scrollIntoViewIfNeeded();
    await expect(page.locator('#conteudo .cena img')).toHaveAttribute('alt',/letreiro TH/);
    await expect(page.getByText(/TH vs\. Breu/i)).toHaveCount(0);
    expect(old).toEqual([]);
  });
}

test('O endereço antigo leva às transmissões sem tocar mídia',async({page})=>{
  await page.goto('/media/abertura-th.html?v=2');
  await expect(page.locator('video,audio,iframe')).toHaveCount(0);
  await page.getByRole('link',{name:'Ir para Ao Vivo'}).press('Enter');
  await expect(page).toHaveURL(/\/#aovivo$/);
  await expect(page.locator('#aovivo')).toBeInViewport();
});
