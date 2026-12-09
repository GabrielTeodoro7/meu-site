const {test,expect}=require('@playwright/test');

test('the JARVIS launcher can recover after the first chat download fails',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let loads=0, fail;
  const waitToFail=new Promise(resolve=>{fail=resolve});
  await page.route('**/jarvis-chat.js?*',async route=>{
    if(++loads!==1)return route.continue();
    await waitToFail;
    return route.fulfill({status:503,body:'Temporary outage'});
  });
  await page.goto('/');
  expect(loads).toBe(0);
  const trigger=page.locator('#gt-bot');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-busy','true');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(()=>loads).toBe(1);
  fail();
  await expect(trigger).toHaveAccessibleName('Tentar abrir J.A.R.V.I.S. novamente');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await expect(dialog).toBeVisible();
  expect(loads).toBe(2);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toHaveAccessibleName('Conversar com J.A.R.V.I.S.');
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await expect(dialog).toBeVisible();
  expect(loads).toBe(2);
});

test.describe('touch recovery',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:844}});
  test('a second tap opens the chat after its first download fails',async({page})=>{
    let loads=0;
    await page.route('**/jarvis-chat.js?*',route=>++loads===1
      ? route.abort('internetdisconnected')
      : route.continue());
    await page.goto('/');
    const trigger=page.locator('#gt-bot');
    await trigger.tap();
    await expect(trigger).toHaveAccessibleName('Tentar abrir J.A.R.V.I.S. novamente');
    await trigger.tap();
    await expect(page.getByRole('dialog',{name:'J.A.R.V.I.S.'})).toBeVisible();
    expect(loads).toBe(2);
  });
});
