const {test,expect}=require('@playwright/test');

test('the mobile guide opens collab instructions and focuses the partnership section',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const external=[];
  await page.route('https://**/*',r=>{external.push(r.request().url());return r.abort()});
  await page.goto('/');
  await page.getByRole('link',{name:'Por onde começar?'}).press('Enter');
  const guide=page.getByRole('dialog',{name:'Seu rolê no GT'});
  const choice=guide.getByRole('button',{name:'Quero propor uma collab'});
  await choice.press('Enter');
  await expect(guide.getByRole('heading',{name:'Bora colaborar?'})).toBeFocused();
  await expect(choice).toHaveAttribute('aria-pressed','true');
  await expect(guide.getByRole('link',{name:'Conheça os canais do Ao Vivo'})).toHaveAttribute('href','#aovivo');
  const open=guide.getByRole('link',{name:'Veja como mandar uma proposta'});
  const box=await open.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  await open.press('Enter');
  await expect(page).toHaveURL(/#parcerias$/);
  await expect(page.getByRole('heading',{name:'Parcerias e collabs.'})).toBeFocused();
  expect(external).toEqual([]);
});
