const {test,expect}=require('@playwright/test');

test('reflex rhythm uses three valid rounds and resets on reload without losing the record',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{Math.random=()=>0;});
  const base=new Date('2026-12-08T18:00:00Z');
  await page.clock.install({time:base});
  await page.clock.pauseAt(new Date(+base+1000));
  await page.goto('/#gt-arcade');
  const start=page.locator('#arcade-start'), target=page.locator('#arcade-target');
  const status=page.locator('#arcade-status'), rhythm=page.locator('#arcade-rhythm');
  await expect(page.locator('#arcade-score')).toHaveText('—');
  await start.press('Enter');
  await expect(target).toBeFocused();
  await target.press('Enter');
  await expect(status).toContainText('não contou');
  await expect(rhythm).toContainText('0 de 3');
  await expect(start).toBeFocused();

  async function round(ms) {
    await start.press('Enter');
    await page.clock.runFor(1200);
    await expect(target).toHaveText('AGORA!');
    await page.clock.runFor(ms);
    await target.press('Enter');
    await expect(status).toContainText(ms+' ms.');
  }
  await round(300);
  await round(100);
  await expect(rhythm).toContainText('2 de 3');
  await round(900);
  await expect(rhythm).toContainText('300 ms (mediana');
  await round(500);
  await expect(rhythm).toContainText('500 ms (mediana');
  await expect(page.locator('#arcade-best')).toHaveText('100 ms');

  await page.reload();
  await expect(rhythm).toContainText('0 de 3');
  await expect(page.locator('#arcade-best')).toHaveText('100 ms');
});
