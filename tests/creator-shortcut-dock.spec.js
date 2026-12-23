const {test,expect}=require('@playwright/test');
test.use({hasTouch:true});

for(const [width,height] of [[320,640],[390,844]]){
  test('the default J.A.R.V.I.S. dock leaves the Creator shortcuts touchable at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height});
    await page.addInitScript(()=>{
      Object.defineProperty(navigator,'share',{value:undefined});
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{}}});
    });
    await page.goto('/');
    const dock=page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'});
    await expect(dock).toBeVisible();
    await page.mouse.wheel(0,40);
    await expect(page.locator('html')).toHaveClass(/quarto/);
    const shortcuts=page.locator('.creator-controls .btn');
    await expect(shortcuts).toHaveCount(3);
    await expect(shortcuts).toHaveText(['Personalizar experiência','Por onde começar?','Compartilhar']);
    for(const shortcut of await shortcuts.all()){
      expect(await shortcut.evaluate(el=>{
        const dock=document.getElementById('gt-bot');
        return dock.getBoundingClientRect().left-el.getBoundingClientRect().right;
      })).toBeGreaterThanOrEqual(4);
      expect((await shortcut.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    const share=page.locator('#creator-share');
    await share.evaluate(el=>{
      const dock=document.getElementById('gt-bot').getBoundingClientRect();
      const box=el.getBoundingClientRect();
      window.scrollBy({top:box.top+box.height/2-dock.top-dock.height/2,behavior:'instant'});
    });
    const button=await share.boundingBox();
    await page.touchscreen.tap(button.x+button.width-4,button.y+button.height/2);
    await expect(page.locator('#creator-share-status')).toHaveText('Link do site copiado.');
    await expect(page.locator('#gt-chat')).not.toBeVisible();
  });
}
