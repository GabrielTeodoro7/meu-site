const {test, expect} = require('@playwright/test');

const signals = [
  ['#resenha .creator-kicker', '255, 46, 166', '50%'],
  ['#conteudo .creator-kicker', '0, 212, 255', '50%'],
  ['#aovivo .section-head .creator-kicker', '0, 212, 255', '50%'],
  ['#fe .faith-banner .creator-kicker', '228, 207, 151', '50%', true],
  ['#lifestyle .section-head .creator-kicker', '187, 252, 119', '50%'],
  ['.creator-arcade .section-head .creator-kicker', '123, 92, 255', '50%'],
  ['.creator-community > .creator-kicker', '255, 138, 92', '50%'],
  ['.creator-pro > div > .creator-kicker', '47, 155, 255', '50%'],
  ['#gt-memory .memory-head .creator-kicker', '0, 212, 255', '2px'],
  ['#parcerias .creator-kicker', '255, 176, 32', '50%'],
];

test('Creator section indicators preserve color, shape and reduced motion', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.addStyleTag({content:signals.map(([selector])=>selector+'::before').join(',')+
    '{animation-play-state:paused!important;animation-delay:9999s!important}'});
  const inspect = () => page.evaluate(selectors => selectors.map(selector => {
    const s = getComputedStyle(document.querySelector(selector), '::before');
    return [s.backgroundColor, s.borderTopLeftRadius, s.animationDuration, s.animationName, s.boxShadow];
  }), signals.map(([selector])=>selector));
  const moving = await inspect();
  for (const [i, [selector, rgb, radius, stationary]] of signals.entries()) {
    expect(moving[i].slice(0,3), selector).toEqual(['rgb('+rgb+')', radius, stationary?'0s':'1.8s']);
    expect(moving[i][3]==='none', selector).toBe(Boolean(stationary));
    expect(moving[i][4], selector).toBe(stationary?'none':'rgba('+rgb+', 0.7) 0px 0px 0px 0px');
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  const still = await inspect();
  for (const [i, [, rgb, radius]] of signals.entries()) {
    expect(still[i].slice(0,4)).toEqual(['rgb('+rgb+')', radius, '0s', 'none']);
  }
});

test('Creator signal CSS fits 12 KiB and leaves headings still with reduced motion', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  const css = page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/jarvis-signal.css'));
  await page.goto('/');
  expect((await (await css).body()).length).toBeLessThanOrEqual(12*1024);
  const lines = await page.locator('h2').evaluateAll(nodes => nodes.map(el=>getComputedStyle(el,'::after'))
    .filter(s=>s.height==='4px' && s.width==='72px').map(s=>s.animationName));
  expect(lines.length).toBeGreaterThan(0);
  expect(lines.every(name=>name==='none')).toBe(true);
});
