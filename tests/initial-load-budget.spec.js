const { test, expect } = require('@playwright/test');

// Cold-browser limits, based on the local Chromium baseline. Use decoded
// sizes so compression/CDN settings cannot mask an oversized first load.
const routes = [
  { path: '/', name: 'Creator', maxKiB: 110, maxRequests: 18 },
  { path: '/pro.html', name: 'Pro', maxKiB: 80, maxRequests: 14 },
];

for (const { path, name, maxKiB, maxRequests } of routes) {
  test(name + ' respects the cold first-load budget before interaction', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 390, height: 844 });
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
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(requested.length, 'initial request count').toBeLessThanOrEqual(maxRequests);

    const decoded = await page.evaluate(() => [
      ...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource'),
    ].filter(entry => new URL(entry.name).origin === location.origin)
      .reduce((total, entry) => total + entry.decodedBodySize, 0));
    expect(decoded, 'resource sizes should be observable').toBeGreaterThan(0);
    expect(decoded, 'initial same-origin KiB, before compression').toBeLessThanOrEqual(maxKiB * 1024);
  });
}
