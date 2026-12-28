const { test, expect } = require('@playwright/test');

const parar = page => page.getByRole('button', { name: 'Parar animação' });
const ligar = page => page.getByRole('button', { name: 'Ligar animação' });
const pedidos = page => { const lista = []; page.on('request', r => lista.push(new URL(r.url()).pathname)); return lista; };
const rolarTudo = page => page.evaluate(async () => {
  for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * .7) {
    scrollTo({ top: y, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 60));
  }
});

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('https://api.github.com/**', r => r.fulfill({ json: [] }));
});

test('o botão do topo desliga a animação, avisa e guarda a escolha', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const lista = pedidos(page);
  await page.goto('/pro.html');
  await expect(page.locator('body')).toHaveClass(/tracking/);
  const caixa = await parar(page).boundingBox();
  expect(Math.min(caixa.width, caixa.height)).toBeGreaterThanOrEqual(40);
  expect(lista.filter(p => p.includes('/fotos'))).toEqual([]);

  await parar(page).click();
  await expect(ligar(page)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-gt-motion', 'off');
  await expect(page.locator('body')).not.toHaveClass(/tracking/);
  await expect(page.getByRole('status').filter({ hasText: 'Animação desligada' })).toBeVisible();

  // Na visita seguinte a página nem baixa a direção do filme.
  lista.length = 0;
  await page.reload();
  await expect(ligar(page)).toBeVisible();
  await expect(page.locator('#fotos-css')).toHaveAttribute('href', /fotos\.css/);
  expect(lista.filter(p => p.includes('/assets/filme/'))).toEqual([]);

  await ligar(page).click();
  await expect(parar(page)).toBeVisible();
  await expect(page.locator('body')).toHaveClass(/tracking/);
  await expect(page.locator('.capa').first()).toBeHidden();
});

test('sem animação, cada capítulo baixa as próprias fotos só quando chega perto', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('gt-motion-pref', 'off'));
  const lista = pedidos(page);
  await page.goto('/pro.html', { waitUntil: 'networkidle' });
  expect(lista.filter(p => p.includes('/assets/pro/fotos/'))).toEqual([]);
  const pesos = await page.evaluate(() => [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
    .filter(e => new URL(e.name).origin === location.origin).reduce((t, e) => t + e.decodedBodySize, 0));
  expect(pesos, 'primeira carga sem animação').toBeLessThanOrEqual(224 * 1024);

  await rolarTudo(page);
  const nomes = ['pede-p', 'pede-1', 'pede-2', 'pede-3', 'aprimore-p', 'aprimore-contraste-p', 'launch-p', 'launch-1', 'launch-5', 'estrada-p'];
  await expect.poll(() => nomes.filter(n => !lista.some(p => p.endsWith(`/fotos/${n}.webp`)))).toEqual([]);
  // As telas soltas dos celulares já estão dentro das fotos.
  expect(lista.filter(p => p.includes('pede-recebido'))).toEqual([]);
  // A última foto pode ter sido pedida e ainda estar a caminho.
  await expect.poll(() => page.locator('.foto img').evaluateAll(l => l.filter(i => !i.alt.trim() || !i.naturalWidth).length)).toBe(0);
});

for (const [largura, altura] of [[320, 640], [390, 844], [768, 1024], [844, 390], [1440, 900]]) {
  test(`a versão em fotos cabe em ${largura}×${altura}`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: altura });
    await page.addInitScript(() => localStorage.setItem('gt-motion-pref', 'off'));
    await page.goto('/pro.html');
    await expect(page.locator('.capa')).toHaveCount(4);
    await rolarTudo(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(largura);
    const fora = await page.locator('main :is(h1,h2,h3,p,a,button,label)').evaluateAll(l => l.filter(e => {
      const r = e.getBoundingClientRect();
      return r.width && e.checkVisibility({ visibilityProperty: true }) && (r.left < -1 || r.right > innerWidth + 1);
    }).map(e => e.textContent.trim().slice(0, 40)));
    expect(fora).toEqual([]);
  });
}

test('sem animação, o boneco posa no nome, leva ao contato e a função fica parada', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  const lista = pedidos(page);
  await page.goto('/pro.html');
  const funcao = page.locator('.funcao');
  await expect(funcao).toHaveClass(/rolando/, { timeout: 9000 });
  // Trocando na tela, o texto lido por leitores continua um só.
  await expect(funcao).toMatchAriaSnapshot('- text: Engenharia de Software');
  await parar(page).click();
  await expect(ligar(page)).toBeVisible();
  await expect(funcao.locator('i').first()).toBeHidden();
  await expect(funcao.locator('span')).toHaveCSS('opacity', '1');
  expect(lista.some(p => p.endsWith('/mini-gabriel.webp'))).toBe(true);
  const boneco = page.locator('.hero').getByRole('link', { name: 'Vamos conversar?' });
  await expect(boneco.locator('span')).toBeInViewport({ ratio: 1 });
  // O link não tem caixa própria: o foco do teclado aparece no balão.
  await page.locator('.redes a').last().focus();
  await page.keyboard.press('Tab');
  await expect(boneco).toBeFocused();
  await expect(boneco.locator('span')).toHaveCSS('outline-style', 'solid');
  await boneco.press('Enter');
  await expect(page).toHaveURL(/#contato$/);
  await expect(page.locator('#contato h2')).toBeInViewport();
});

test('desligar no meio do conserto mantém o LaunchControl na tela', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/pro.html');
  await expect(page.locator('body')).toHaveClass(/tracking/);
  await page.locator('.launch').evaluate(a => scrollTo({ top: a.getBoundingClientRect().top + scrollY + a.offsetHeight * .6, behavior: 'instant' }));
  await expect(page.locator('.etapas .agora')).toHaveCount(1);
  await parar(page).click();
  await expect(ligar(page)).toBeVisible();
  await expect(page.locator('.etapas')).toBeInViewport();
});

test('quem liga a animação é atendido mesmo com o aparelho pedindo menos movimento', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/pro.html');
  await expect(page.locator('body')).not.toHaveClass(/tracking/);
  await ligar(page).click();
  await expect(page.locator('body')).toHaveClass(/tracking/);
  await page.reload();
  await expect(parar(page)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-gt-motion', 'sempre');
  await parar(page).click();
  await expect(ligar(page)).toBeVisible();
  await page.reload();
  await expect(ligar(page)).toBeVisible();
});

test('a chave de alto contraste troca a foto e as cores do capítulo inteiro', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gt-motion-pref', 'off'));
  await page.goto('/pro.html');
  const escura = page.locator('.aprimore .capa .foto').nth(1), capitulo = page.locator('.aprimore');
  await expect(escura).toHaveCSS('clip-path', /polygon/);
  const antes = await capitulo.evaluate(e => getComputedStyle(e).backgroundColor);
  await page.getByRole('switch', { name: 'Alto contraste' }).check();
  await expect(escura).toHaveCSS('clip-path', 'none');
  expect(await capitulo.evaluate(e => getComputedStyle(e).backgroundColor)).not.toBe(antes);
  await page.getByRole('button', { name: 'Reiniciar' }).or(page.locator('.aprimore .simulate')).first().click();
  await expect(page.getByRole('switch', { name: 'Alto contraste' })).not.toBeChecked();
});

for(const recurso of ['fotos.js','fotos.css']){
  test('pausar o Pro não depende de '+recurso+' responder',async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.clock.install();
    let liberar, iniciou;
    const espera=new Promise(resolve=>liberar=resolve);
    const requisicao=new Promise(resolve=>iniciou=resolve);
    await page.route('**/assets/pro/'+recurso+'?*',async route=>{
      iniciou();
      await espera;
      await route.continue();
    });
    try{
      await page.goto('/pro.html');
      await expect(page.locator('body')).toHaveClass(/tracking/);
      await parar(page).click();
      await requisicao;
      await page.clock.fastForward(1300);
      await expect(page.locator('html')).toHaveAttribute('data-gt-motion','off',{timeout:1300});
      await expect(page.locator('body')).not.toHaveClass(/tracking/);
      await expect(ligar(page)).toBeVisible();
      expect(await page.evaluate(()=>localStorage.getItem('gt-motion-pref'))).toBe('off');
      const resposta=page.waitForResponse(response=>new URL(response.url()).pathname.endsWith('/'+recurso));
      liberar();
      await resposta;
      await expect(page.locator('#fotos-css')).toHaveAttribute('href',/fotos\.css/);
      await ligar(page).click();
      await expect(page.locator('body')).toHaveClass(/tracking/);
      await expect(parar(page)).toBeVisible();
    }finally{liberar()}
  });
}
