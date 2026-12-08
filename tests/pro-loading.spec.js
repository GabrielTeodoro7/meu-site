const {test,expect}=require('@playwright/test');

async function stubData(page) {
  const calls={repos:0,profile:0,posts:0};
  await page.route('https://api.github.com/**',route=>{
    if(new URL(route.request().url()).pathname.endsWith('/repos')){
      calls.repos++;
      return route.fulfill({json:[{name:'LaunchControl',description:'Projeto de teste',updated_at:'2026-01-01'}]});
    }
    calls.profile++;
    return route.fulfill({json:{public_repos:1,followers:0,following:0}});
  });
  await page.route('**/posts.json',route=>{
    calls.posts++;
    return route.fulfill({json:[{title:'Publicação de teste',text:'Texto de teste'}]});
  });
  return calls;
}
test('Pro only fetches projects and posts on first use of those tabs',async({page})=>{
  const calls=await stubData(page);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/pro.html',{waitUntil:'networkidle'});
  await expect(page.locator('#panel-sobre')).toBeVisible();
  expect(calls).toEqual({repos:0,profile:0,posts:0});
  await page.locator('[data-tab=projetos]').click();
  await expect(page.locator('#repos')).toContainText('LaunchControl');
  await expect(page.locator('#github-stats')).toContainText(/repositórios públicos/i);
  await expect(page.locator('#github-stats .stat')).toHaveCount(4);
  await expect(page.locator('#github-stats-live')).toHaveCount(0);
  expect(calls).toEqual({repos:1,profile:1,posts:0});
  await page.locator('[data-tab=resenha]').click();
  await expect(page.locator('#posts')).toContainText('Publicação de teste');
  await page.locator('[data-tab=projetos]').click();
  await expect(page.locator('#repos')).toContainText('LaunchControl');
  await page.waitForLoadState('networkidle');
  expect(calls).toEqual({repos:1,profile:1,posts:1});
});
test('direct Pro link loads projects without fetching posts',async({page})=>{
  const calls=await stubData(page);
  await page.goto('/pro.html#projetos');
  await expect(page.locator('#repos')).toContainText('LaunchControl');
  await expect(page.locator('#github-stats')).toContainText(/repositórios públicos/i);
  expect(calls).toEqual({repos:1,profile:1,posts:0});
});
