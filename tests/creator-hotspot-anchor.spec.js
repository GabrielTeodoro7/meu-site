const {test,expect}=require('@playwright/test');
test('a pending hash event for the same destination does not release the reading anchor',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
 await page.route('https://player.kick.com/**',r=>r.abort());
 await page.goto('/#historia');
 const destination=page.locator('#historia');
 await expect(page.locator('html')).toHaveClass(/quarto/);
 await expect(destination).toBeInViewport();
 await page.addStyleTag({content:'html,body{overflow-anchor:none!important;scroll-behavior:auto!important}'});
 const top=await destination.evaluate(el=>Math.round(el.getBoundingClientRect().top));
 await page.evaluate(()=>{
   window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:location.href.split('#')[0],newURL:location.href}));
   document.querySelector('#conteudo').style.paddingBlockEnd='1100px';
 });
 await expect.poll(()=>destination.evaluate((el,top)=>Math.abs(Math.round(el.getBoundingClientRect().top)-top),top),{timeout:1500}).toBeLessThanOrEqual(2);
});

test('an object selected after the photo layout mounts retains its destination when content above grows',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
 await page.route('https://player.kick.com/**',r=>r.abort());
 await page.goto('/');
 await page.locator('h1').press('Shift'); // Wake the lazy photo layout without choosing a destination.
 await expect(page.locator('html')).toHaveClass(/quarto/);
 await page.addStyleTag({content:'html,body{overflow-anchor:none!important;scroll-behavior:auto!important}'});
 await page.locator('.pontos a[href="#muay-thai"]').press('Enter');
 await expect(page).toHaveURL(/#muay-thai$/);
 await expect(page.locator('#muay-thai')).toBeInViewport();
 await page.evaluate(()=>{document.querySelector('#conteudo').style.paddingBlockEnd='1100px'});
 await expect(page.locator('#muay-thai').getByRole('heading',{name:'Muay Thai'})).toBeInViewport();
});

test('the Muay Thai hotspot lands on its card before and after rotation',async({browser})=>{
 const context=await browser.newContext({hasTouch:true,isMobile:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
 try{
  const page=await context.newPage();
  await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
  await page.route('https://player.kick.com/**',r=>r.abort());
  for(const [width,height] of [[390,844],[844,390]]){
   await page.goto('/?view='+width);
   await page.setViewportSize({width,height});
   await page.locator('.pontos a[href="#muay-thai"]').tap();
   await expect(page).toHaveURL(/#muay-thai$/);
   await expect(page.locator('#muay-thai')).toBeInViewport();
  }
 }finally{await context.close();}
});
