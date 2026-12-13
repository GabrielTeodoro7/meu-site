const {test,expect}=require('@playwright/test');

test.describe('native Arcade navigation with scripts off',()=>{
  test.use({javaScriptEnabled:false});
  for(const [width,height] of [[320,640],[320,800],[780,290]]){
    test('the map lands at the Arcade title and the next Tab reaches the games at '+width+'×'+height,async({page})=>{
      await page.setViewportSize({width,height});
      await page.goto('/');
      const link=page.getByRole('navigation',{name:'O que tem por aqui'}).getByRole('link',{name:/Arcade/});
      await link.press('Enter');
      await expect(page).toHaveURL(/#gt-arcade$/);
      const target=page.locator('#gt-arcade');
      const title=target.getByRole('heading',{name:'Arcade do Universo GT'});
      await expect(target).toBeFocused();
      await expect(title).toBeInViewport({ratio:1});
      expect(await target.locator('button,a').count()).toBe(0);
      expect((await target.boundingBox()).height).toBeLessThan(height/2);
      await page.keyboard.press('Tab');
      await expect(page.getByRole('navigation',{name:'Jogos do Arcade'}).getByRole('link').first()).toBeFocused();
    });
  }
});
