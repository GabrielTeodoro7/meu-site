const {test,expect}=require('@playwright/test');

test.use({launchOptions:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}});

test('Creator usa as fotos quando a luz do quarto 3D não chega',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.route('https://player.kick.com/**',r=>r.abort());
  await page.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext;
    const getParameter=WebGL2RenderingContext.prototype.getParameter;
    HTMLCanvasElement.prototype.getContext=function(kind,options){
      return getContext.call(this,kind,kind==='webgl2'?{...options,failIfMajorPerformanceCaveat:false}:options);
    };
    WebGL2RenderingContext.prototype.getParameter=function(name){
      return name===0x9246||name===this.RENDERER?'Placa de teste':getParameter.call(this,name);
    };
  });
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  const requested=page.waitForRequest('**/quarto-luz.webp?*');
  await page.route('**/quarto-luz.webp?*',async route=>{
    await gate;
    await route.continue().catch(()=>{});
  });
  try{
    await page.goto('/#aovivo',{waitUntil:'domcontentloaded'});
    await requested;
    const root=page.locator('html');
    await expect(root).toHaveClass(/\bquarto\b/);
    await expect(root).not.toHaveClass(/quarto-filme|quarto-vivo/,{timeout:12000});
    await expect(page.locator('.studio-view')).toBeHidden();
    await expect.poll(()=>page.locator('#aovivo .cena img').evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator('#aovivo h2')).toBeInViewport();
    release();
    await expect(page.locator('#aovivo a[href="https://kick.com/souoth"]').first()).toBeVisible();
    await expect(page.locator('canvas.quarto-tela')).toHaveCount(0);
  }finally{release();}
});
