const {test,expect}=require('@playwright/test');

for(const stays of [true,false]){
  test('a stalled Creator guide '+(stays?'opens the map and can be retried':'does not steal focus'),async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.clock.install();
    let release;
    const held=new Promise(resolve=>release=resolve), attempts=[];
    await page.route('**/creator-guide.js?*',async route=>{
      attempts.push(route.request().url());
      if(attempts.length===1)await held;
      await route.continue().catch(()=>{});
    });
    try{
      await page.goto('/');
      const guide=page.getByRole('link',{name:'Por onde começar?'});
      const map=page.locator('#creator-map-title');
      const dialog=page.getByRole('dialog',{name:'Seu rolê no GT'});
      await guide.press('Enter');
      await expect.poll(()=>attempts.length).toBe(1);
      await expect(guide).toHaveAttribute('aria-busy','true');
      const other=page.locator('#creator-share');
      if(!stays)await other.focus();
      await page.clock.fastForward(6500);
      await expect(guide).not.toHaveAttribute('aria-busy','true',{timeout:2200});
      if(stays){
        await expect(page).toHaveURL(/#creator-map-title$/);
        await expect(map).toBeFocused();
      }else{
        await expect(page).not.toHaveURL(/#creator-map-title$/);
        await expect(other).toBeFocused();
      }
      const late=page.waitForResponse(r=>r.url()===attempts[0]);
      release();
      await late;
      await expect(dialog).not.toBeVisible();
      await guide.press('Enter');
      await expect(dialog).toBeVisible();
      expect(attempts.length).toBe(2);
      expect(attempts[1]).not.toBe(attempts[0]);
    }finally{release();}
  });
}
