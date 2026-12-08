const {test,expect}=require('@playwright/test');

test('partnerships is a usable mobile home section before the separate professional area',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto('/#parcerias');
  const section=page.getByRole('region',{name:'Parcerias e collabs.'});
  await expect(section).toBeVisible();
  const contact=section.getByRole('link',{name:'Propor no Instagram'});
  await expect(contact).toHaveAttribute('href','https://www.instagram.com/ugabrielteodoro/');
  await expect(contact).toHaveAttribute('rel','noopener noreferrer');
  expect((await contact.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await section.evaluate(e=>e.nextElementSibling.classList.contains('creator-pro'))).toBe(true);
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).click();
  await page.getByLabel('Sua pergunta').fill('Quero propor uma parceria para a live');
  await page.getByLabel('Sua pergunta').press('Enter');
  const answer=page.getByRole('dialog',{name:'J.A.R.V.I.S.'}).getByRole('link',{name:'Ver Parcerias'});
  await expect(answer).toHaveAttribute('href','#parcerias');
});

test('no partnership form or external contact link is fabricated when no official profile is configured',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[],nextLive:null}}));
  await page.goto('/#parcerias');
  const section=page.getByRole('region',{name:'Parcerias e collabs.'});
  await expect(section.getByRole('link')).toHaveCount(0);
  await expect(section.locator('form').or(section.locator('input'))).toHaveCount(0);
  await expect(section).toContainText('Contato pelos canais oficiais');
});
