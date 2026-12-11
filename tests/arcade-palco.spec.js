const {test,expect}=require('@playwright/test');

test('Acende o Palco opens from Arcade without any first-load game requests',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const requests=[];
  page.on('request',request=>requests.push(new URL(request.url()).pathname));
  await page.goto('/#gt-arcade',{waitUntil:'networkidle'});
  expect(requests.some(path=>path.includes('/assets/arcade/palco/'))).toBe(false);
  await page.getByRole('link',{name:'Jogar Acende o Palco'}).press('Enter');
  await expect(page.getByRole('heading',{name:'Acende o Palco'})).toBeVisible();
  const board=page.getByRole('group',{name:'Luzes do palco'});
  const lamps=board.getByRole('button');
  await expect(lamps).toHaveCount(9);
  const boxes=await lamps.evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
  expect(boxes.every(r=>r.left>=0&&r.right<=320&&r.width>=44&&r.height>=44)).toBe(true);
  await expect(lamps.nth(4)).toHaveAttribute('aria-pressed','false');
  await expect(lamps.first()).toHaveAttribute('aria-pressed','true');
  await lamps.nth(4).press('Enter');
  await expect(page.getByRole('status')).toContainText('Palco aceso em 1 jogada.');
  await expect(lamps.nth(4)).toBeFocused();
  await expect(board.locator('button[aria-pressed="true"]')).toHaveCount(9);
  await lamps.nth(4).press('Enter');
  await expect(page.getByRole('status')).toContainText('Palco aceso em 1 jogada.');
  await page.getByRole('button',{name:'Recomeçar'}).press('Enter');
  await expect(board.locator('button[aria-pressed="true"]')).toHaveCount(4);
  await page.getByRole('link',{name:'Voltar ao Arcade'}).press('Enter');
  await expect(page.locator('#gt-arcade')).toBeVisible();
});

for(const [name,steps] of [['Ensaio',[0,4,8]],['Show',[0,2,4,6,8]]]){
  test(name+' has a solvable board and keeps its controls usable',async({page})=>{
    await page.goto('/assets/arcade/palco/');
    await page.getByRole('button',{name,exact:true}).press('Enter');
    const lamps=page.getByRole('group',{name:'Luzes do palco'}).getByRole('button');
    await lamps.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(lamps.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(lamps.nth(4)).toBeFocused();
    for(const step of steps)await lamps.nth(step).press('Enter');
    await expect(page.getByRole('status')).toHaveText('Palco aceso em '+steps.length+' jogadas.');
  });
}
