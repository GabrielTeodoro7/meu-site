const {test,expect}=require('@playwright/test');

for(const width of [390,1280]){
  test(`rodapé no quarto mantém contraste com tema claro a ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:844});
    await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
    await page.route('https://**/*',r=>r.abort());
    await page.goto('/#aovivo');
    const root=page.locator('html');
    await expect(root).toHaveAttribute('data-theme','light');
    await expect(root).toHaveClass(/\bquarto\b/);
    const footer=page.locator('.creator-footer');
    await footer.scrollIntoViewIfNeeded();
    const ratios=await footer.locator('span,a').evaluateAll(items=>{
      const luminance=color=>color.match(/\d+/g).slice(0,3).map(Number).map(v=>{
        const x=v/255;
        return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
      }).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
      const surface=getComputedStyle(items[0].closest("footer")).backgroundColor;
      const bg=luminance(surface==="rgba(0, 0, 0, 0)"?getComputedStyle(document.body).backgroundColor:surface);
      return items.map(e=>{
        const fg=luminance(getComputedStyle(e).color);
        return [e.textContent.trim(),(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)];
      });
    });
    expect(ratios).toHaveLength(5);
    for(const [label,contrast] of ratios)expect(contrast,label).toBeGreaterThanOrEqual(4.5);
  });
}
