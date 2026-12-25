const {test,expect}=require('@playwright/test');
for(const [width,height] of [[320,640],[375,812],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]]){
  test('Serra · enquadramento e movimento a '+width,async({page},info)=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'no-preference',colorScheme:width===375?'light':'dark'});
    for (const path of ['/', '/pro.html']) {
      await page.goto(path);
      await page.evaluate(()=>document.fonts.ready);
      const home=path==='/';
      const target=page.locator(home?'.vista img':'.pro-signature');
      if(home){ await target.evaluate(img=>img.decode()); expect((await target.boundingBox()).width).toBe(width); }
      if(process.env.GT_PROOF) await page.screenshot({path:process.env.GT_PROOF+'/'+(home?'th':'pro')+width+'.jpg'});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      const title=page.locator('h1').first();
      expect(await title.evaluate(h=>h.scrollWidth<=h.clientWidth+1)).toBeTruthy();
      if(home){
        await page.evaluate(()=>scrollTo({top:200,behavior:'instant'}));
        await expect.poll(()=>target.evaluate(e=>getComputedStyle(e).transform)).not.toBe('none');
        await page.emulateMedia({reducedMotion:'reduce'});
        await expect(target).toHaveCSS('transform','none');
      }
    }
  });
}

test('Voz só é carregada por escolha e o ditado local exige revisão',async({page})=>{
  await page.addInitScript(()=>{
    window.SpeechRecognition=class {
      static async available(opts){return opts.processLocally?'available':'unavailable'}
      get processLocally(){return this.local}
      set processLocally(value){this.local=value}
      start(){
        this.onresult({results:[[{transcript:'Onde vejo a live?'}]]});
        this.onend();
      }
    };
  });
  const requests=[];
  page.on('request',r=>{if(new URL(r.url()).pathname.endsWith('/voice.js')) requests.push(r.url())});
  await page.goto('/');
  await page.locator('#gt-bot').click();
  const voice=page.getByRole('button',{name:'Opções de voz'});
  await expect(voice).toBeVisible();
  expect(requests).toHaveLength(0);
  await voice.click();
  await page.getByRole('button',{name:'Ditar pergunta'}).click();
  await expect(page.locator('#gt-chat-q')).toHaveValue('Onde vejo a live?');
  await expect(page.locator('.gt-ask')).toHaveCount(0);
});
