const {test,expect}=require('@playwright/test');

test('memory game fits a small phone and supports keyboard play',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{Math.random=()=>0.999999;});
  await page.goto('/');
  await page.locator('#memory-start').click();
  const board=page.getByRole('group',{name:'Cartas de memória'});
  const cards=board.getByRole('button');
  await expect(cards).toHaveCount(12);
  await expect(cards.first()).toBeFocused();
  const boxes=await cards.evaluateAll(elements=>elements.map(el=>{const {left,right,width,height}=el.getBoundingClientRect();return [left,right,width,height];}));
  expect(boxes.every(([left,right,width,height])=>left>=0&&right<=320&&width>=44&&height>=44)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(cards.first()).toHaveAttribute('aria-label','Carta 1, Ao vivo');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  const close=page.locator('#memory-close-pair');
  await expect(close).toBeFocused();
  await expect(page.locator('#memory-status')).toContainText('Não formam um par');
  await page.keyboard.press('Enter');
  await expect(cards.nth(1)).toBeFocused();
  await expect(cards.first()).toHaveAttribute('aria-label','Carta 1, fechada');
  await expect(page.locator('#memory-attempts')).toHaveText('1');
});

test('memory game keeps the best local result without losing it on restart',async({page})=>{
  await page.addInitScript(()=>{Math.random=()=>0.999999;});
  await page.goto('/');
  await page.locator('#memory-start').click();
  const cards=page.locator('#gt-memory .memory-card');
  for(let i=0;i<6;i++){
    await cards.nth(i).click();
    await cards.nth(i+6).click();
  }
  await expect(page.locator('#memory-status')).toContainText('6 jogadas. Novo recorde pessoal');
  await expect(page.locator('#memory-record')).toHaveText('6');
  await page.locator('#memory-start').click();
  await expect(page.locator('#memory-attempts')).toHaveText('0');
  await expect(cards.first()).toHaveAttribute('aria-label','Carta 1, fechada');
  await page.reload();
  await expect(page.locator('#memory-record')).toHaveText('6');
});
