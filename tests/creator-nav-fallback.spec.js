const {test,expect}=require('@playwright/test');

for(const [width,blocked] of [[320,false],[390,true]]) {
  test.describe('Creator navigation fallback '+width,()=>{
    test.use({javaScriptEnabled:blocked});
    test('mobile header links work without the menu script',async({page})=>{
      await page.setViewportSize({width,height:640});
      if(blocked) await page.route('**/creator.js?*',route=>route.abort());
      await page.goto('/');
      const native=page.locator('.creator-native-menu');
      const summary=native.locator('summary');
      const link=native.getByRole('link',{name:'Fé',exact:true});
      await expect(link).toBeHidden();
      await expect(page.locator('#creator-menu')).toBeHidden();
      await expect(summary).toBeVisible();
      expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await summary.press('Enter');
      await expect(link).toBeVisible({timeout:1100});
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
  await expect(menu).toBeFocused({timeout:10000});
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
  await expect(first).toBeFocused({timeout:10000});
  await expect(menu).toBeHidden();
  await expect(menu).toHaveAttribute('aria-expanded','false');
  const theme=page.locator('#theme-toggle');
  await theme.focus();
  await page.setViewportSize({width:390,height:780});
  await expect(theme).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded','false');
});

test('Creator keeps the focused menu control visible until the resize handler transfers focus',async({page})=>{
  await page.addInitScript(()=>{
    const match=window.matchMedia.bind(window);
    window.creatorResizeQueue=[];
    window.matchMedia=query=>{
      const result=match(query);
      if(query==='(width > 1100px)'||query==='(max-width:1100px)'){
        const add=result.addEventListener.bind(result);
        result.addEventListener=(type,callback,options)=>add(type,event=>{
          window.creatorResizeQueue.push(()=>callback.call(result,event));
        },options);
      }
      return result;
    };
  });
  await page.setViewportSize({width:1280,height:780});
  await page.goto('/');
  const nav=page.getByRole('navigation',{name:'Navegação principal'});
  const faith=nav.getByRole('link',{name:'Fé',exact:true});
  const menu=page.locator('#creator-menu');
  const releaseResize=()=>page.evaluate(()=>window.creatorResizeQueue.splice(0).forEach(resize=>resize()));
  await faith.focus();
  await page.setViewportSize({width:390,height:780});
  await page.waitForFunction(()=>window.creatorResizeQueue.length===1,undefined,{polling:100,timeout:10000});
  await expect(faith).toBeVisible({timeout:1500});
  await expect(faith).toBeFocused();
  await releaseResize();
  await expect(menu).toBeFocused();
  await expect(nav).toBeHidden();
  await page.setViewportSize({width:1280,height:780});
  await page.waitForFunction(()=>window.creatorResizeQueue.length===1,undefined,{polling:100,timeout:10000});
  await expect(menu).toBeVisible({timeout:1500});
  await expect(menu).toBeFocused();
  await releaseResize();
  await expect(nav.getByRole('link').first()).toBeFocused();
  await expect(menu).toBeHidden();
});
