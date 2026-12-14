const {test,expect}=require('@playwright/test');

for(const [width,blocked] of [[320,false],[390,true]]) {
  test.describe('Creator navigation fallback '+width,()=>{
    test.use({javaScriptEnabled:blocked});
    test('mobile header links work without the menu script',async({page})=>{
      await page.setViewportSize({width,height:640});
      if(blocked) await page.route('**/creator.js?*',route=>route.abort());
      await page.goto('/');
      const nav=page.getByRole('navigation',{name:'Navegação principal'});
      const link=nav.getByRole('link',{name:'Fé',exact:true});
      await expect(link).toBeVisible({timeout:1100});
      await expect(page.locator('#creator-menu')).toBeHidden();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      await link.press('Enter');
      await expect(page).toHaveURL(/#fe$/);
      await expect(page.locator('#fe h2').first()).toBeInViewport();
    });
  });
}
