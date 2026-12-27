const {test,expect}=require('@playwright/test');
test.use({hasTouch:true,isMobile:true});

for(const [width,height,fallback] of [[320,568,false],[390,700,false],[667,375,false],[390,700,true]]){
  test('menu Creator oferece alvos confortáveis a '+width+' px'+(fallback?' sem o script':''),async({page})=>{
    await page.setViewportSize({width,height});
    await page.route('https://**/*',route=>route.abort());
    if(fallback)await page.route('**/creator.js?*',route=>route.abort());
    await page.goto('/');
    const menu=page.locator('#creator-menu');
    await (fallback?page.locator('.creator-native-menu summary'):menu).tap();
    const nav=page.getByRole('navigation',{name:'Navegação principal'});
    const faith=nav.getByRole('link',{name:'Fé',exact:true});
    await expect(faith).toBeVisible();
    for(const link of await nav.getByRole('link').all()){
      const box=await link.boundingBox();
      expect(box.width,await link.innerText()).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x+box.width).toBeLessThanOrEqual(width);
    }
    await faith.tap({position:{x:4,y:22}});
    await expect(page).toHaveURL(/#fe$/);
    await expect(page.locator('#fe h2').first()).toBeInViewport();
    if(!fallback)await expect(menu).toHaveAttribute('aria-expanded','false');
  });
}
