const {test, expect}=require('@playwright/test');

async function seek(page,fraction){
  await page.locator('.studio-view').evaluate((section,t)=>{
    const booth=section.querySelector('.booth');
    const span=section.offsetHeight-booth.offsetHeight;
    scrollTo({behavior:'instant',top:scrollY+section.getBoundingClientRect().top-68+span*t});
  },fraction);
}

async function proof(page,tag){
  if(process.env.GT_PROOF) await page.screenshot({path:process.env.GT_PROOF+'/'+tag+'.jpg'});
  if(process.env.GITHUB_HEAD_REF!=='creator/travessia-fones-th')return;
  const jpg=await page.screenshot({type:'jpeg',quality:82});
  const formatted=await page.evaluate(async b64=>{
    const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'image/jpeg'}));
    const canvas=document.createElement('canvas');
    canvas.width=Math.min(bitmap.width,800);
    canvas.height=canvas.width*bitmap.height/bitmap.width;
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.76).split(',')[1];
  },jpg.toString('base64'));
  console.log('GTFRAME_'+tag+'_'+formatted+'_END');
}

for(const [width,height] of [[320,640],[375,812],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080],[2560,1080]]){
  test('Travessia reversível a '+width,async({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'no-preference',colorScheme:width===375?'light':'dark'});
    await page.route('https://player.kick.com/**',r=>r.abort());
    const errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(r.url().includes('/fones-'))requests.push(r.url())});
    await page.goto('/');
    await page.evaluate(()=>document.fonts.ready);
    const record=[1440,390].includes(width);
    if(record)await proof(page,'capa'+width);
    expect(requests).toHaveLength(0);
    const booth=page.locator('.booth'),canvas=booth.locator('canvas');
    for(const [p,angle] of [[0,0],[.43,23.5],[.16,4]]){
      await seek(page,p);
      // Arredondamento de meio quadro pode variar entre viewports fracionárias.
      await expect.poll(async()=>Math.abs(Number(await canvas.getAttribute('data-angle',{timeout:2000})??'-10')-angle)).toBeLessThanOrEqual(.5);
      await expect(canvas).toBeVisible();
      expect(Math.abs((await booth.boundingBox()).y-68)).toBeLessThan(2);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      if(record && p!==.16)await proof(page,(p?'meio':'fone')+width);
    }
    await seek(page,.99);
    await expect(booth.locator('.cue')).toContainText('Bora pra');
    await booth.locator('img').evaluate(img=>img.decode());
    if(record)await proof(page,'sala'+width);
    if(record){
      for(const [id,tag] of [['#aovivo','kick'],['#conteudo','video'],['.ridge','final']]){
        await page.locator(id).evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
        await page.waitForLoadState('networkidle');
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
        await proof(page,tag+width);
      }
    }
    await page.locator('.breu').scrollIntoViewIfNeeded();
    await expect(page.locator('.breu')).toHaveAttribute('href',/abertura-th.html/);
    await page.locator('#lifestyle').evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
    await expect(page.locator('.life-card.ready').first()).toBeAttached();
    if(record){
      await page.waitForLoadState('networkidle');
      await proof(page,'vida'+width);
    }
    expect(errors).toEqual([]);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(canvas).toBeHidden();
    expect((await page.locator('.studio-view').boundingBox()).height).toBeLessThan(height);
  });
}

for(const mode of ['saveData','reduce','off','offline']){
  test('Cabine acessível sem giro em '+mode,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion:mode==='reduce'?'reduce':'no-preference'});
    await page.addInitScript(mode=>{
      if(mode==='saveData') Object.defineProperty(navigator,'connection',{value:{saveData:true}});
      if(mode==='off') localStorage.setItem('gt-motion-pref','off');
    },mode);
    const requests=[];
    await page.route('**/fones-*.webp',r=>{requests.push(r.request().url());return r.abort()});
    await page.goto('/');
    await seek(page,.2);
    const booth=page.locator('.booth');
    await expect(booth.locator('img')).toBeVisible();
    if(mode==='offline') await expect(page.locator('.studio-view')).toHaveClass(/still/);
    else expect(requests).toHaveLength(0);
    await expect(booth.locator('canvas')).toBeHidden();
    await expect(page.locator('#aovivo')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  });
}

for(const [width,height] of [[320,640],[375,812],[390,844],[430,932],[701,600],[768,1024],[1024,768],[1440,900],[1920,1080],[2560,1080]]){
  test('Áreas do estúdio a '+width,async({page})=>{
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
      await proof(page,'casaco');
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
      for(const [i,target] of ['#aovivo','#conteudo','#historia','#muay-thai','#gt-arcade','#fe','media/abertura-th.html?v=2'].entries()){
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
