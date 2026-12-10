const {test,expect}=require('@playwright/test');

test('Creator Resenha recovers a bad response without reloading the working catalog',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let posts=0,config=0,release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/creator.json',route=>{
    config++;
    return route.fulfill({json:{channels:{},videos:[]}});
  });
  await page.route('**/posts.json',async route=>{
    if(++posts===1)return route.fulfill({json:{wrong:true}});
    await gate;
    return route.fulfill({json:[{title:'Voltou à Resenha',text:'Post de teste',category:'resenha'}]});
  });
  await page.goto('/#resenha');
  const section=page.locator('#resenha');
  const retry=section.getByRole('button',{name:'Tentar carregar a Resenha novamente'});
  try {
    await expect(section.getByText('Publicações temporariamente indisponíveis.')).toBeVisible({timeout:2500});
    await retry.press('Enter');
    await expect(retry).toHaveAttribute('aria-disabled','true');
    await retry.press('Enter');
    await expect.poll(()=>posts).toBe(2);
  }finally{release()}
  await expect(section.getByRole('heading',{name:'Voltou à Resenha'})).toBeVisible();
  await expect(section.getByRole('heading',{name:'Voltou à Resenha'})).toBeFocused();
  await expect(retry).toBeHidden();
  await expect(page.locator('#creator-feed').getByRole('heading',{name:'Voltou à Resenha'})).toBeVisible();
  expect(posts).toBe(2);
  expect(config).toBe(1);
});

test('Creator keeps Resenha retry operable after another network failure',async({page})=>{
  let posts=0;
  await page.route('**/posts.json',route=>{
    if(++posts<3)return route.fulfill({status:503});
    return route.fulfill({json:[]});
  });
  await page.goto('/#resenha');
  const section=page.locator('#resenha');
  const retry=section.getByRole('button',{name:'Tentar carregar a Resenha novamente'});
  await expect(retry).toBeVisible();
  await retry.press('Enter');
  await expect.poll(()=>posts).toBe(2);
  await expect(retry).not.toHaveAttribute('aria-disabled','true');
  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(section.getByText('Nenhuma publicação disponível no momento.')).toBeVisible();
  await expect(section.locator('#creator-posts')).toBeFocused();
  await expect(retry).toBeHidden();
  expect(posts).toBe(3);
});
