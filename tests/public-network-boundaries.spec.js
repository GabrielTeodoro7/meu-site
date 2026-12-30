const {test,expect}=require('@playwright/test');

// All external responses here are fixtures. Nothing is sent to external servers.
for(const [path,allowedFrames,allowedAPI] of [
  ['/index.html',['https://player.kick.com/souoth','https://www.youtube-nocookie.com/embed/abc123DEF45'],false],
  ['/pro.html',[],true],
]){
  test(path+' limits embedded pages and network requests to its real integrations',async({page})=>{
    await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
    const unexpected=[];
    await page.route('https://**/*',route=>{
      const {hostname}=new URL(route.request().url());
      if(hostname==='gt-policy-test.invalid')unexpected.push(route.request().url());
      if(hostname==='api.github.com')return route.fulfill({json:{},headers:{'Access-Control-Allow-Origin':'*'}});
      return route.fulfill({contentType:'text/html',body:'<p>Fixture local</p>',headers:{'Access-Control-Allow-Origin':'*'}});
    });
    await page.goto(path);
    await page.evaluate(()=>{
      window.gtPolicyViolations=[];
      document.addEventListener('securitypolicyviolation',e=>{
        if(e.blockedURI.startsWith('https://gt-policy-test.invalid'))window.gtPolicyViolations.push(e.effectiveDirective);
      });
      const frame=document.createElement('iframe');
      frame.src='https://gt-policy-test.invalid/frame';
      document.body.append(frame);
    });
    expect(await page.evaluate(async()=>{
      try {await fetch('https://gt-policy-test.invalid/data');return 'allowed'}catch{return 'blocked'}
    })).toBe('blocked');
    await expect.poll(()=>page.evaluate(()=>window.gtPolicyViolations.sort())).toEqual(['connect-src','frame-src']);
    expect(unexpected).toEqual([]);
    expect(await page.evaluate(async()=> (await fetch('creator.json')).ok)).toBe(true);
    if(allowedAPI)expect(await page.evaluate(async()=> (await fetch('https://api.github.com/users/GabrielTeodoro7')).ok)).toBe(true);
    for(const src of allowedFrames){
      await page.evaluate(src=>{
        const frame=document.createElement('iframe');
        frame.dataset.policyAllowed='true';
        frame.src=src;
        document.body.append(frame);
      },src);
      await expect(page.frameLocator('iframe[data-policy-allowed][src="'+src+'"]').getByText('Fixture local')).toBeVisible();
    }
  });
}
