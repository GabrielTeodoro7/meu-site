const { test, expect } = require('@playwright/test');

for (const mode of ['on','system-reduced','site-off']) {
  test('JARVIS face reaction respects motion preference: ' + mode, async ({page}) => {
    await page.setViewportSize({width:390,height:740});
    await page.emulateMedia({reducedMotion:mode === 'system-reduced' ? 'reduce' : 'no-preference'});
    await page.goto('/');
    if (mode === 'site-off') await page.locator('html').evaluate(el => el.dataset.gtMotion = 'off');
    const button = page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'});
    await button.click();
    const dialog = page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
    const input = dialog.getByLabel('Sua pergunta');
    const animation = () => page.locator('[data-hologram]').evaluate(img => getComputedStyle(img).animationName);
    for (const [question,which] of [['Resenha','a'],['O que é o PedeON?','b']]) {
      await input.fill(question);
      await input.press('Enter');
      await expect(dialog.locator('.gt-hologram')).toHaveAttribute('data-reply',which);
      expect(await animation()).toBe(mode === 'on' ? 'gt-reply-' + which : 'none');
      await expect(input).toBeFocused();
    }
    await input.press('Escape');
    await expect(dialog).not.toBeVisible();
    await button.press('Enter');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.gt-hologram')).not.toHaveAttribute('data-reply',/.+/);
  });
}
