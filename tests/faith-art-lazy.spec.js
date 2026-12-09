const {test,expect}=require('@playwright/test');

for(const [width,height] of [[390,844],[1440,900]]){
  test('the decorative Catholic stained glass loads near its section at '+width,async({page})=>{
    await page.setViewportSize({width,height});
    const calls=[];
    page.on('request',r=>{if(new URL(r.url()).pathname.endsWith('/gt-vitral.svg'))calls.push(r.url());});
    await page.goto('/',{waitUntil:'networkidle'});
    const stage=page.locator('#fe .faith-catholic');
    const art=stage.locator('img');
    await expect(art).toHaveCount(0);
    expect(calls).toHaveLength(0);
    await stage.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(art).toHaveAttribute('alt','');
    await expect.poll(()=>art.evaluate(e=>e.complete&&e.naturalWidth>0)).toBe(true);
    await expect(art).toBeInViewport();
    expect(calls).toHaveLength(1);
    const bounds=await art.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x+bounds.width).toBeLessThanOrEqual(width);
  });
}

test.describe('without JavaScript',()=>{
  test.use({javaScriptEnabled:false,viewport:{width:390,height:844}});
  test('the decorative image and Catholic section remain usable',async({page})=>{
    await page.goto('/#fe');
    const section=page.locator('#fe');
    await expect(section.getByRole('heading',{name:/FÉ CATÓLICA/})).toBeVisible();
    const art=section.locator('img');
    await art.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await expect.poll(()=>art.evaluate(e=>e.complete&&e.naturalWidth>0)).toBe(true);
    await expect(art).toHaveAttribute('alt','');
    await expect(art).toBeInViewport();
  });
});

test('the art is still available if viewport observation is unsupported',async({page})=>{
  await page.addInitScript(()=>{delete window.IntersectionObserver});
  await page.goto('/#fe');
  const art=page.locator('#fe .faith-catholic img');
  await expect.poll(()=>art.evaluate(e=>e.complete&&e.naturalWidth>0)).toBe(true);
  await expect(art).toHaveCount(1);
});
