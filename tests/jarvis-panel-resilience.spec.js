const {test,expect}=require('@playwright/test');

for(const stalled of ['posts.json','creator.json']){
  test('Painel GT updates independently while '+stalled+' stalls',async({page})=>{
    await page.setViewportSize({width:320,height:640});
    let releaseAvailable, releaseStalled;
    const available = new Promise(resolve => releaseAvailable=resolve);
    const pending = new Promise(resolve => releaseStalled=resolve);
    const creator={videos:[],nextLive:null,channels:{tiktok:'https://www.tiktok.com/@example'}};
    const posts=[{title:'Postagem de teste',date:'2026-02-01',text:'Teste local.',category:'resenha'}];
    const started=new Map();
    await page.route(/\/(creator|posts)\.json$/,async route=>{
      const file=new URL(route.request().url()).pathname.split('/').pop();
      const count=(started.get(file)||0)+1;
      started.set(file,count);
      const json=file==='creator.json'?creator:posts;
      if(count===1) return route.fulfill({json});
      await (file===stalled ? pending : available);
      await route.fulfill({json}).catch(()=>{});
    });
    try{
      await page.goto('/');
      await expect.poll(()=>[...started.values()]).toEqual([1,1]);
      await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).press('Enter');
      const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
      await dialog.getByText('Painel GT',{exact:true}).click();
      const panel=dialog.locator('#gt-brief');
      const focus=panel.getByRole('link',{name:'Modo Pro'});
      await focus.focus();
      await expect.poll(()=>[...started.values()]).toEqual([2,2]);
      releaseAvailable();
      const ready=stalled==='posts.json'?'Sem horário futuro anunciado.':'No feed: Postagem de teste';
      await expect(panel).toContainText(ready,{timeout:4000});
      await expect(panel).toContainText('Dados dos clipes não disponíveis.');
      await expect(focus).toBeFocused();
      releaseStalled();
      await expect(panel).toContainText('Nenhum vídeo listado.');
      await expect(focus).toBeFocused();
    }finally{releaseAvailable();releaseStalled();}
  });
}

for(const end of ['closing','timeout']){
  test('Painel GT cancels pending requests on '+end,async({page})=>{
    await page.clock.install();
    const requests=new Map(), cancelled=[];
    let release;
    const hold=new Promise(resolve=>release=resolve);
    const files=/\/(creator|posts)\.json$/;
    await page.route(files,async route=>{
      const file=new URL(route.request().url()).pathname.split('/').pop();
      const count=(requests.get(file)||0)+1;
      requests.set(file,count);
      if(count===1) return route.fulfill({json:file==='posts.json'?[]:{videos:[],channels:{}}});
      await hold;
      await route.abort().catch(()=>{});
    });
    page.on('requestfailed',request=>{if(files.test(request.url()))cancelled.push(request.url());});
    try{
      await page.goto('/');
      await expect.poll(()=>[...requests.values()]).toEqual([1,1]);
      await page.locator('#gt-bot').press('Enter');
      const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
      await expect.poll(()=>[...requests.values()]).toEqual([2,2]);
      if(end==='closing') await dialog.getByRole('button',{name:'Fechar chat'}).click();
      else await page.clock.fastForward(10200);
      await expect.poll(()=>cancelled.length).toBe(2);
      if(end==='timeout') await expect(dialog).toBeVisible();
      else await expect(dialog).not.toBeVisible();
    }finally{release();}
  });
}
