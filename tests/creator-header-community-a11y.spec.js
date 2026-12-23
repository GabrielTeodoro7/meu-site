const {test,expect}=require('@playwright/test');

function luminance(rgb){
  const [r,g,b]=rgb.map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}

for(const width of [390,1366]){
  test(`Creator has a named home link and readable community buttons in light mode at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:844});
    await page.addInitScript(()=>localStorage.setItem('gt-theme','light'));
    await page.route('**/assets/serra/quarto.css*',route=>route.abort());
    await page.goto('/#redes');
    const links=page.locator('#community-links a');
    await expect(links).toHaveCount(4);
    const colors=await links.evaluateAll(nodes=>nodes.map(node=>{
      const rgba=value=>value.match(/[\d.]+/g).map(Number);
      const [r,g,b]=rgba(getComputedStyle(node).color);
      const layers=[];
      for(let el=node;el;el=el.parentElement)
        layers.push(rgba(getComputedStyle(el).backgroundColor));
      const bg=layers.reverse().reduce((under,[r,g,b,a=1])=>
        [r,g,b].map((channel,i)=>channel*a+under[i]*(1-a)),[255,255,255]);
      return {label:node.textContent,fg:[r,g,b],bg};
    }));
    for(const {label,fg,bg} of colors){
      expect(fg,label).toBeDefined();
      expect(bg,label).toBeDefined();
      const [low,high]=[luminance(fg),luminance(bg)].sort((a,b)=>a-b);
      expect((high+.05)/(low+.05),label).toBeGreaterThanOrEqual(4.5);
    }
    await expect(page.locator('.creator-brand')).toHaveAccessibleName('Universo GT');
  });
}
