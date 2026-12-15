const {test,expect}=require('@playwright/test');

for(const width of [390,1280]){
  test('Palco composes two real site sections by native scroll at '+width,async({page})=>{
    await page.setViewportSize({width,height:820});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.route('https://player.kick.com/**',r=>r.abort());
    await page.goto('/');
    const root=page.locator('html'),stage=page.locator('.stage-logo'),live=page.locator('.live-stage');
    const scroll=async n=>page.evaluate(top=>scrollTo({top,behavior:'instant'}),n);
    await scroll(110);
    await expect(root).toHaveAttribute('data-creator-camera','');
    const zoom=()=>stage.evaluate(e=>getComputedStyle(e).transform);
    await expect.poll(zoom).not.toBe('none');
    const wide=await zoom();
    await scroll(310);
    await expect.poll(zoom).not.toBe(wide);
    const align=offset=>page.locator('#aovivo').evaluate((el,n)=>scrollTo({top:el.getBoundingClientRect().top+scrollY-n,behavior:'instant'}),offset);
    const matte=()=>live.evaluate(e=>getComputedStyle(e,'::after').clipPath);
    const onAir=page.locator('#aovivo');
    const arriveAt=async (offset,low,high)=>{
      await expect.poll(async()=>{
        const {top,arrival,active}=await onAir.evaluate(e=>({
          top:e.getBoundingClientRect().top,
          arrival:Number(e.style.getPropertyValue('--arrival')),
          active:e.hasAttribute('data-fly-in')
        }));
        if(Math.abs(top-offset)>2){await align(offset);return false;}
        return active&&arrival>low&&arrival<high;
      }).toBe(true);
    };
    await arriveAt(650,.20,.30);
    await expect.poll(matte).not.toBe('none');
    const closed=await matte();
    await arriveAt(320,.90,1);
    await expect.poll(matte).not.toBe(closed);
    await expect(page.getByRole('link',{name:'Assistir na KICK'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(root).not.toHaveAttribute('data-creator-camera');
    expect(await live.evaluate(e=>getComputedStyle(e,'::after').content)).toBe('none');
    const fixed=await matte();
    await align(565);
    await expect.poll(matte).toBe(fixed);
  });
}
