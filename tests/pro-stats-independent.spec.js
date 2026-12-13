const { test, expect } = require('@playwright/test');

for (const delayed of ['perfil', 'lista']) {
  test('Pro displays the first GitHub source without waiting for '+delayed, async ({ page }) => {
    let release;
    const wait = new Promise(resolve => { release = resolve; });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('https://api.github.com/**', async route => {
      const list = new URL(route.request().url()).pathname.endsWith('/repos');
      if (delayed === (list ? 'lista' : 'perfil')) await wait;
      return route.fulfill({json: list
        ? [{name:'Projeto-teste',language:'Java',stargazers_count:7}]
        : {public_repos:12,followers:4}});
    });
    await page.goto('/pro.html#projetos');
    const stats = page.locator('#github-stats');
    const stars = stats.locator('.stat').filter({hasText:'Estrelas nos repositórios listados'}).getByRole('heading');
    const followers = stats.locator('.stat').filter({hasText:'Seguidores'}).getByRole('heading');
    try {
      await expect(delayed === 'perfil' ? stars : followers).toHaveText(delayed === 'perfil' ? '7' : '4', { timeout: 1300 });
      await expect(delayed === 'perfil' ? followers : stars).toHaveText('…');
    } finally { release(); }
    await expect(stars).toHaveText('7');
    await expect(followers).toHaveText('4');
  });
}
