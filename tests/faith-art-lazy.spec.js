const {test,expect}=require('@playwright/test');

test.describe('without JavaScript',()=>{
  test.use({javaScriptEnabled:false,viewport:{width:390,height:844}});
  test('the decorative image and Catholic section remain usable',async({page})=>{
    await page.goto('/#fe');
    const section=page.locator('#fe');
    await expect(section.getByRole('heading',{name:'Fé católica.'})).toBeVisible();
    await expect(page.locator('#anima')).toBeHidden();
    const art=section.locator('img');
    await art.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await expect.poll(()=>art.evaluate(e=>e.complete&&e.naturalWidth>0)).toBe(true);
    await expect(art).toHaveAttribute('alt','');
    await expect(art).toBeInViewport();
  });
});
