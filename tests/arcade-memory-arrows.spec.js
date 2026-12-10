const {test,expect}=require('@playwright/test');

test('memory arrow keys follow the visual board when the viewport changes',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto('/#gt-memory');
  await page.locator('#memory-challenge').press('Enter');
  const board=page.getByRole('group',{name:'Cartas de memória'});
  const cards=board.getByRole('button');
  await expect(cards.first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(cards.nth(4)).toBeFocused({timeout:1500});
  await page.keyboard.press('ArrowRight');
  await expect(cards.nth(5)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(cards.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(cards.first()).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(cards.first()).toBeFocused();
  await page.setViewportSize({width:1280,height:800});
  await page.keyboard.press('ArrowDown');
  await expect(cards.nth(6)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(cards.nth(6)).toHaveAttribute('data-state','shown');
  await page.keyboard.press('Tab');
  await expect(cards.nth(7)).toBeFocused();
  await expect(board).toHaveAccessibleDescription(/setas.*Enter/i);
});
