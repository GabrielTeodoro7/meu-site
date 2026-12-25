const {test,expect}=require('@playwright/test');

test('the portfolio shows the real cover before the 3D module arrives',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  let release;
  const hold=new Promise(resolve=>{release=resolve});
  await page.route('**/assets/filme/direcao.js?*',async r=>{await hold;await r.abort('failed')});
  try{
    await page.goto('/pro.html',{waitUntil:'domcontentloaded'});
    await expect(page.locator('.pro-signature img')).toBeVisible({timeout:1200});
    await expect(page.locator('h1 span').first()).toHaveCSS('color','rgb(35, 39, 46)',{timeout:1200});
    await expect(page.getByRole('link',{name:'Currículo (PDF)'}).first()).toBeInViewport();
  }finally{release()}
});

test('without WebGL the portrait is not covered by decorative doors',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(name,...args){return name==='webgl2'?null:get.call(this,name,...args)};
    self.portasVistas=false;
    new MutationObserver(records=>{
      for(const record of records)for(const node of record.addedNodes)if(node.matches?.('.portas'))self.portasVistas=true;
    }).observe(document,{childList:true,subtree:true});
  });
  const direction=page.waitForResponse(r=>r.url().includes('/assets/filme/direcao.js?'));
  await page.goto('/pro.html',{waitUntil:'networkidle'});
  await direction;
  expect(await page.evaluate(()=>self.portasVistas)).toBe(false);
  await expect(page.locator('.pro-signature img')).toBeVisible();
});
