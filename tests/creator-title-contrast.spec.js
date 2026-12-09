const {test,expect}=require('@playwright/test');

function luminance(rgb){
  const linear=rgb.map(c=>c/255).map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4);
  return linear[0]*0.2126+linear[1]*0.7152+linear[2]*0.0722;
}

for(const width of [320,1280]){
  test('light Creator title gradients stay legible at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.addInitScript(()=>localStorage.setItem('gt-theme','light'));
    await page.goto('/#parcerias');
    const colors=await page.locator('.creator-hero h1 em,#parcerias-title,#aovivo h2').evaluateAll(elements=>{
      const rgb=value=>value.match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map(Number);
      return elements.map(el=>{
        const style=getComputedStyle(el);
        const stops=[...style.backgroundImage.matchAll(/rgb\(\d+, \d+, \d+\)/g)].map(m=>rgb(m[0]));
        let background;
        for(let e=el;e&&!background;e=e.parentElement)background=rgb(getComputedStyle(e).backgroundColor);
        return {title:el.textContent,stops,background};
      });
    });
    expect(colors).toHaveLength(3);
    for(const {title,stops,background} of colors){
      expect(stops.length,title).toBeGreaterThan(1);
      expect(background,title).toBeTruthy();
      const bg=luminance(background);
      // Keep every animated stop darker than its surface, with a margin above the large-text floor.
      for(const stop of stops){
        const ink=luminance(stop);
        expect((bg+0.05)/(ink+0.05),title+' · '+stop).toBeGreaterThanOrEqual(4.5);
      }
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
