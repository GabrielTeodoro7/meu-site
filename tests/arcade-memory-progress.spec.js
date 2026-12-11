const {test,expect}=require('@playwright/test');

test('Memory tracks pairs through a complete round and compares the personal record',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{Math.random=()=>0.999999;localStorage.setItem('gt-memory-best','6');});
  await page.goto('/#gt-memory');
  await page.locator('#memory-start').press('Enter');
  const cards=page.locator('#gt-memory .memory-card');
  const pairs=page.locator('#memory-pairs');
  const status=page.locator('#memory-status');
  const record=page.locator('#memory-record');
  await expect(pairs).toHaveText('0 / 6');
  await cards.nth(0).press('Enter');
  await cards.nth(1).press('Enter');
  await expect(pairs).toHaveText('0 / 6');
  await page.locator('#memory-close-pair').press('Enter');
  for(let i=0;i<6;i++){
    await cards.nth(i).press('Enter');
    await cards.nth(i+6).press('Enter');
    await expect(pairs).toHaveText((i+1)+' / 6');
  }
  await expect(status).toContainText('1 jogada a mais que seu recorde.');
  await expect(record).toHaveText('6');
  await page.locator('#memory-start').press('Enter');
  for(let i=0;i<6;i++){
    await cards.nth(i).press('Enter');
    await cards.nth(i+6).press('Enter');
  }
  await expect(status).toContainText('Você igualou seu recorde.');
  await page.locator('#memory-challenge').press('Enter');
  await expect(pairs).toHaveText('0 / 8');
  await expect(record).toHaveText('—');
});

test('the short mode finishes in four pairs and keeps a separate record',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{Math.random=()=>0.999999;localStorage.setItem('gt-memory-best','7');});
  await page.goto('/#gt-memory');
  const quick=page.getByRole('button',{name:'Rápido · 4 pares'});
  await expect(quick).toBeVisible({timeout:2000});
  const box=await quick.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  await quick.press('Enter');
  const cards=page.locator('#gt-memory .memory-card');
  await expect(cards).toHaveCount(8);
  await expect(cards.first()).toBeFocused();
  for(let i=0;i<4;i++){
    await cards.nth(i).press('Enter');
    await cards.nth(i+4).press('Enter');
  }
  await expect(page.locator('#memory-pairs')).toHaveText('4 / 4');
  await expect(page.locator('#memory-record')).toHaveText('4');
  expect(await page.evaluate(()=>[localStorage.getItem('gt-memory-quick-best'),localStorage.getItem('gt-memory-best')])).toEqual(['4','7']);
  await page.locator('#memory-start').press('Enter');
  await expect(cards).toHaveCount(12);
  await expect(page.locator('#memory-record')).toHaveText('7');
});
