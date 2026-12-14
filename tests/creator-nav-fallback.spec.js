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

test('Creator moves keyboard focus to the visible menu control when the layout narrows',async({page})=>{
  await page.setViewportSize({width:1280,height:780});
  await page.goto('/');
  const nav=page.getByRole('navigation',{name:'Navegação principal'});
  const link=nav.getByRole('link',{name:'Fé',exact:true});
  const menu=page.locator('#creator-menu');
  await link.focus();
  await expect(link).toBeFocused();
  await page.setViewportSize({width:390,height:780});
  await expect(menu).toBeFocused({timeout:1500});
  await expect(menu).toHaveAttribute('aria-expanded','false');
  await menu.press('Enter');
  await expect(link).toBeVisible();
  await link.press('Enter');
  await expect(page).toHaveURL(/#fe$/);
  await expect(page.locator('#fe h2').first()).toBeFocused();
});

test('Creator moves keyboard focus into visible navigation when the layout widens',async({page})=>{
  await page.setViewportSize({width:390,height:780});
  await page.goto('/');
  const menu=page.locator('#creator-menu');
  const nav=page.getByRole('navigation',{name:'Navegação principal'});
  await menu.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded','true');
  const first=nav.getByRole('link').first();
  await page.setViewportSize({width:1280,height:780});
  await expect(first).toBeFocused({timeout:1500});
  await expect(menu).toBeHidden();
  await expect(menu).toHaveAttribute('aria-expanded','false');
  const theme=page.locator('#theme-toggle');
  await theme.focus();
  await page.setViewportSize({width:390,height:780});
  await expect(theme).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded','false');
});
