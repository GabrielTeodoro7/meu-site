const { test, expect } = require('@playwright/test');

// Cold-browser limits, based on the local Chromium baseline. Use decoded
// sizes so compression/CDN settings cannot mask an oversized first load.
const routes = [
  // Com a animação parada. Ligada, o quarto entra depois do load e creator-quarto-webgl.spec.js mede os dois juntos.
  { path: '/', name: 'Creator', maxKiB: 110, maxRequests: 18 },
  // O filme trocou arte por código: 122 KiB de código e 102 de arte. A soma continua em 224 KiB.
  // filme-webgl.spec.js confere esse teto com a cena 3D ligada.
  { path: '/pro.html', name: 'Pro', maxKiB: 122, maxRequests: 14 },
  { path: '/admin.html', name: 'GT Studio', maxKiB: 58, maxRequests: 12 },
];

for (const { path, name, maxKiB, maxRequests } of routes) {
  test(name + ' respects the cold first-load budget before interaction', async ({ page, baseURL }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    if (name === 'Creator') await page.emulateMedia({ reducedMotion: 'reduce' });
    const origin = new URL(baseURL).origin;
    const requested = [];
    const unhealthy = [];
    page.on('request', request => requested.push(request.url()));
    page.on('response', response => {
      if (response.status() >= 400) unhealthy.push(`${response.status()} ${response.url()}`);
    });
    // Fail the assertion for unexpected third parties without sending them any traffic.
    await page.route('**/*', route => new URL(route.request().url()).origin === origin
      ? route.continue() : route.abort());
    await page.goto(path, { waitUntil: 'networkidle' });
    expect(requested.filter(url => new URL(url).origin !== origin), 'premature third-party calls').toEqual([]);
    expect(unhealthy, 'initial HTTP errors').toEqual([]);
    if (name === 'Creator') {
      const legacy = ['/creator-map.css', '/arcade-memory.css', '/arcade.js'];
      expect(requested.filter(url => legacy.includes(new URL(url).pathname)),
        'Arcade and its styles should wait until the visitor gets close').toEqual([]);
    }
    if (name === 'Pro') {
      const files=requested.map(url => new URL(url).pathname);
      expect(files,'Pro styles should not require the Creator cinematic bundle').not.toContain('/cinematic.css');
      expect(files,'the gallery should wait until its images are nearby').not.toContain('/assets/pro/visor.js');
    }
    await expect(page.locator('iframe')).toHaveCount(0);
    // Keep the existing non-art limits. Bound the new local scene separately.
    const art = file => file.startsWith('/assets/serra/');
    const sceneRequests = requested.filter(url => art(new URL(url).pathname));
    expect(sceneRequests.length).toBeLessThanOrEqual(name==='GT Studio'?0:4);
    expect(requested.length-sceneRequests.length).toBeLessThanOrEqual(maxRequests);
    expect(requested).not.toContain(origin+'/assets/serra/th.webp');

    const sizes = await page.evaluate(() => [
      ...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource'),
    ].filter(entry => new URL(entry.name).origin === location.origin)
      .map(entry => ({ file: new URL(entry.name).pathname, bytes: entry.decodedBodySize }))
      .sort((left, right) => right.bytes - left.bytes));

    const decoded = sizes.reduce((total, entry) => total + entry.bytes, 0);
    const sceneBytes = sizes.filter(entry=>art(entry.file)).reduce((sum,entry)=>sum+entry.bytes,0);
    const artLimit = ({Creator:92, Pro:102, 'GT Studio':0})[name]*1024;
    expect(sceneBytes).toBeLessThanOrEqual(artLimit);
    expect(decoded-sceneBytes).toBeLessThanOrEqual(maxKiB*1024);
    const limit = maxKiB * 1024 + artLimit;
    const remaining = limit - decoded;
    const biggest = sizes.slice(0, 5).map(({ file, bytes }) => `${file} ${bytes} B`).join(', ');
    const summary = `${name}: ${decoded}/${limit} B; ${remaining} B de margem; ${requested.length}/${maxRequests+(artLimit?4:0)} requisições.`;
    console.log(`[Orçamento inicial] ${summary} Maiores recursos: ${biggest}`);
    await testInfo.attach('orcamento-inicial.json', {
      body: JSON.stringify({ page: name, decoded, limit, remaining, requests: requested.length, maxRequests, sizes }, null, 2),
      contentType: 'application/json',
    });
    expect(decoded, 'resource sizes should be observable').toBeGreaterThan(0);
    expect(decoded, `initial same-origin KiB, before compression. ${summary} Maiores recursos: ${biggest}`)
      .toBeLessThanOrEqual(limit);
  });
}
