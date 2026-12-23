const {test,expect}=require('@playwright/test');

function luminance(rgb){
  const linear=rgb.map(c=>c/255).map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4);
  return linear[0]*0.2126+linear[1]*0.7152+linear[2]*0.0722;
}

for(const width of [320,1280]){
  test('light Creator titles stay legible at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.addInitScript(()=>localStorage.setItem('gt-theme','light'));
    await page.goto('/#parcerias');
    await expect(page.locator('html')).toHaveClass(/quarto/);
    const colors=await page.locator('.creator-hero h1 em,#parcerias-title,#aovivo h2,#fe h2').evaluateAll(elements=>{
      const rgb=value=>value.match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map(Number);
      return elements.map(el=>{
        const style=getComputedStyle(el);
        let background;
        for(let e=el;e&&!background;e=e.parentElement)background=rgb(getComputedStyle(e).backgroundColor);
        return {title:el.textContent,image:style.backgroundImage,ink:rgb(style.webkitTextFillColor),background};
      });
    });
    expect(colors).toHaveLength(4);
    for(const {title,image,ink,background} of colors){
      expect(image,title).toBe('none');
      const [dark,light]=[luminance(ink),luminance(background)].sort((a,b)=>a-b);
      expect((light+0.05)/(dark+0.05),title).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test('Creator headings keep visible system text when forced colors strip gradients',async({page})=>{
  await page.emulateMedia({forcedColors:'active'});
  await page.goto('/#parcerias');
  for(const selector of ['.creator-hero h1 em','#parcerias-title']){
    const heading=page.locator(selector);
    await expect(heading).toHaveCSS('background-image','none');
    await expect(heading).not.toHaveCSS('color','rgba(0, 0, 0, 0)');
  }
});


for(const [width,theme] of [[320,'dark'],[1280,'light']]){
  test(`Creator section title colors stay still at ${width}px in ${theme} mode`,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.addInitScript(theme=>localStorage.setItem('gt-theme',theme),theme);
    await page.goto('/#aovivo');
    await expect(page.locator('html')).toHaveClass(/quarto/);
    const titles=page.locator('#aovivo h2,#conteudo h2,#resenha h2');
    await expect(titles).toHaveCount(3);
    const styles=await titles.evaluateAll(headings=>headings.map(heading=>{
      const style=getComputedStyle(heading);
      return [style.animationName,style.backgroundImage];
    }));
    for(const [animation,background] of styles){
      expect(animation).toBe('none');
      expect(background).toBe('none');
    }
  });
}
