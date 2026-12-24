const {test, expect}=require('@playwright/test');

async function proof(page,tag){
  if(process.env.GT_PROOF) await page.screenshot({path:process.env.GT_PROOF+'/'+tag+'.jpg'});
}

for(const [width,height] of [[320,640],[390,844],[768,1024],[1024,768],[1440,900],[2560,1080]]){
  test('Da abertura à vida real, sem sobra lateral, a '+width,async({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'no-preference',colorScheme:width===390?'light':'dark'});
    await page.route('https://player.kick.com/**',r=>r.abort());
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/quarto/);
    for(const alvo of ['.creator-hero','#aovivo','#conteudo','#lifestyle']){
      await page.locator(alvo).evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
    await expect(page.getByRole('link',{name:'Letreiro · Redes do TH'})).toHaveAttribute('href','#redes');
    await expect(page.locator('.life-card.ready').first()).toBeAttached();
    expect(errors).toEqual([]);
  });
}

// A passagem em que ele põe o fone depende da cena em 3D. Sem ela, a abertura emenda no "Ao vivo".
for(const mode of ['saveData','reduce','off','sem placa de vídeo','sem o código da cena']){
  test('Sem a cena, a abertura mostra a foto e emenda no Ao vivo: '+mode,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion:mode==='reduce'?'reduce':'no-preference'});
    await page.addInitScript(mode=>{
      if(mode==='saveData') Object.defineProperty(navigator,'connection',{value:{saveData:true}});
      if(mode==='off') localStorage.setItem('gt-motion-pref','off');
    },mode);
    if(mode==='sem o código da cena') await page.route('**/assets/filme/**',r=>r.abort());
    await page.goto('/');
    const foto=page.locator('.vista img');
    await expect.poll(()=>foto.evaluate(e=>e.complete&&e.currentSrc)).toContain('/quarto/oi-p.webp');
    await expect(foto).toHaveAttribute('alt',/TH em miniatura/);
    await expect(page.locator('.vista picture')).toHaveCSS('opacity','1');
    await expect(page.locator('.studio-view')).toBeHidden();
    const [capa,live]=await page.locator('.creator-hero,#aovivo').evaluateAll(l=>l.map(e=>e.getBoundingClientRect()).map(r=>[r.top,r.bottom]));
    expect(Math.abs(live[0]-capa[1])).toBeLessThan(60);
    await expect(page.locator('#aovivo')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  });
}

for(const [width,height] of [[320,640],[375,812],[390,844],[430,932],[701,600],[768,1024],[1024,768],[1440,900],[1920,1080],[2560,1080]]){
  test('Objetos do quarto a '+width,async({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'no-preference',colorScheme:width===375?'light':'dark'});
    await page.goto('/');
    await page.evaluate(async()=>{await document.fonts.ready;await document.querySelector('.vista img').decode()});
    if([320,375,768,1024,1920].includes(width))await proof(page,'mesa'+width);
    const points=page.locator('.pontos a');
    await expect(points).toHaveCount(7);
    const blocked=await points.evaluateAll(items=>items.filter(a=>{
      const r=a.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return r.width<44||r.height<44||x<22||x>innerWidth-22||
        (y<innerHeight && document.elementFromPoint(x,y)?.closest('a')!==a);
    }).map(a=>a.textContent));
    expect(blocked).toEqual([]);
    if(width===1440){
      await points.nth(2).hover();
      await expect(points.nth(2).locator('span')).toHaveCSS('opacity','1');
      await proof(page,'boneco');
    }
    await points.nth(2).press('Enter');
    await expect(page).toHaveURL(/#historia$/);
    await expect(page.locator('#historia')).toBeFocused();
    await expect(page.locator('#historia')).toBeInViewport();
    if([390,1440].includes(width)){
      await expect(page.locator('#historia')).toHaveClass(/ready/);
      await page.waitForLoadState('networkidle');
      await proof(page,'historia'+width);
    }
  });
}
test('Os sete objetos funcionam por toque com e sem JavaScript',async({browser})=>{
  for(const javaScriptEnabled of [true,false]){
    const page=await browser.newPage({javaScriptEnabled,hasTouch:true,viewport:{width:320,height:640},reducedMotion:'reduce'});
    try{
      for(const [i,target] of ['#aovivo','#conteudo','#historia','#muay-thai','#gt-arcade','#fe','#redes'].entries()){
        await page.goto('/');
        const point=page.locator('.pontos a').nth(i);
        await expect(point).toHaveAttribute('href',target);
        await point.tap();
        await expect.poll(()=>page.url().endsWith(target)).toBe(true);
        if(target.startsWith('#'))await expect(page.locator(target)).toBeInViewport();
      }
    }finally{await page.close()}
  }
});
