const { test, expect } = require('@playwright/test');

for (const [width, height] of [[320, 480], [320, 640], [780, 290]]) {
  test('the round keeps its focused control visible at '+width+'×'+height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#gt-arcade');
    const start = page.locator('#arcade-start');
    const target = page.locator('#arcade-target');
    await start.click();
    await expect(target).toBeFocused();
    await expect(target).toBeInViewport({ ratio: 0.98, timeout: 900 });
    await page.keyboard.press('Escape');
    await expect(start).toBeFocused();
    await expect(start).toBeInViewport({ ratio: 0.98, timeout: 900 });
  });
}

for (const moveFocus of [false, true]) {
  test(moveFocus ? 'returning to Reflex does not steal focus from another game' : 'returning to a canceled Reflex round makes the next attempt reachable', async ({page}) => {
    await page.setViewportSize({width:320,height:480});
    await page.addInitScript(()=>{Math.random=()=>0;});
    await page.clock.install();
    await page.goto('/#gt-arcade');
    await page.clock.pauseAt(await page.evaluate(()=>Date.now()+60000));
    const start=page.locator('#arcade-start'), target=page.locator('#arcade-target');
    const other=page.locator('#memory-start');
    const setHidden=async hidden=>page.evaluate(value=>{
      Object.defineProperty(document,'hidden',{value,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    },hidden);
    await start.press('Enter');
    await expect(target).toBeFocused();
    await setHidden(true);
    await expect(target).toBeDisabled();
    if(moveFocus)await other.focus();
    await page.clock.fastForward(7000);
    await setHidden(false);
    await expect(page.locator('#arcade-status')).toContainText('Rodada cancelada.');
    if(moveFocus){
      await expect(other).toBeFocused();
    }else{
      await expect(start).toBeFocused({timeout:2000});
      await expect(start).toBeInViewport({ratio:.98});
      await page.keyboard.press('Enter');
      await expect(target).toBeFocused();
    }
  });
}
