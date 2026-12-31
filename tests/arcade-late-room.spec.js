const {test,expect}=require('@playwright/test');
for(const width of [320,390,1280]){
  test('late room preserves the focused Reflex target at '+width,async({page})=>{
    await page.setViewportSize({width,height:width===320?480:720});
    await page.emulateMedia({reducedMotion:'reduce'});
    let release;
    const wait=new Promise(resolve=>{release=resolve});
    await page.route('**/serra/quarto.css*',async route=>{await wait;await route.continue()});
    await page.goto('/#gt-arcade',{waitUntil:'domcontentloaded'});
    const target=page.locator('#arcade-target');
    await page.locator('#arcade-start').click();
    await expect(target).toBeFocused();
    await expect(target).toBeInViewport({ratio:.98});
    release();
    await expect(page.locator('html')).toHaveClass(/quarto/);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await expect(target).toBeInViewport({ratio:.98,timeout:900});
    await expect(target).toBeFocused();
  });
}
