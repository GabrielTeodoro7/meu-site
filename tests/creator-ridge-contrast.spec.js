const {test,expect}=require('@playwright/test');

// Check the background at the actual solid white glyph pixels, not the whole photo.
for(const width of [390,1440]){
  test('Frase sobre a serra permanece legível a '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:844});
    await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
    await page.route('https://**/*',route=>route.abort());
    await page.goto('/index.html');
    const phrase=page.locator('.ridge p');
    await phrase.scrollIntoViewIfNeeded();
    await expect(page.locator('html')).toHaveClass(/\bquarto\b/);
    await expect(page.locator('.ridge img')).toHaveJSProperty('complete',true);
    await phrase.scrollIntoViewIfNeeded();
    const foreground=await phrase.screenshot();
    await phrase.evaluate(e=>{
      e.style.setProperty('color','transparent','important');
      e.style.setProperty('text-shadow','none','important');
    });
    const background=await phrase.screenshot();
    const result=await page.evaluate(async({fg,bg})=>{
      async function rgba(base64){
        const image=new Image();image.src='data:image/png;base64,'+base64;
        await image.decode();
        const canvas=document.createElement('canvas');
        canvas.width=image.width;canvas.height=image.height;
        const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
        return ctx.getImageData(0,0,image.width,image.height).data;
      }
      const [a,b]=await Promise.all([rgba(fg),rgba(bg)]);
      const linear=v=>v<=10.31475?v/255/12.92:((v/255+.055)/1.055)**2.4;
      let samples=0,min=21;
      for(let i=0;i<a.length;i+=4){
        if(Math.min(a[i],a[i+1],a[i+2])<250||Math.max(b[i],b[i+1],b[i+2])>=245)continue;
        const y=.2126*linear(b[i])+.7152*linear(b[i+1])+.0722*linear(b[i+2]);
        samples++;min=Math.min(min,1.05/(y+.05));
      }
      return {samples,min};
    },{fg:foreground.toString('base64'),bg:background.toString('base64')});
    expect(result.samples).toBeGreaterThan(100);
    expect(result.min).toBeGreaterThanOrEqual(3);
  });
}
