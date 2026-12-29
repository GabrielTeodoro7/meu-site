const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');

test('Creator permite os módulos locais sem executar script inline inesperado',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://**/*',route=>route.abort());
  const html=await fs.readFile('index.html','utf8');
  await page.route(url=>url.pathname==='/index.html',route=>route.fulfill({
    contentType:'text/html',
    body:html.replace('</head>','<script>window.gtPolicyMarker=true</script></head>')
  }));
  await page.goto('/index.html');
  await expect(page.locator('#creator-results')).not.toBeEmpty();
  await page.locator('#gt-customize').click();
  await expect(page.getByRole('dialog',{name:'Personalizar experiência'})).toBeVisible();
  expect(await page.evaluate(()=>window.gtPolicyMarker===true)).toBe(false);
});
