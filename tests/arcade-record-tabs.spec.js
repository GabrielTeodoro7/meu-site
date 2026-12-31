const {test,expect}=require('@playwright/test');

async function saveInOtherTab(page,key,value){
  const other=await page.context().newPage();
  try{
    await other.goto('/robots.txt');
    await other.evaluate(([key,value])=>localStorage.setItem(key,value),[key,value]);
  }finally{await other.close()}
}

test('Memória preserva o melhor resultado de outra aba antes de comparar a rodada',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{Math.random=()=>0.999999});
  await page.goto('/#gt-memory');
  await page.locator('#memory-quick').press('Enter');
  const cards=page.locator('.memory-card');
  await cards.nth(0).press('Enter');
  await cards.nth(1).press('Enter');
  await page.locator('#memory-close-pair').press('Enter');
  await saveInOtherTab(page,'gt-memory-quick-best','4');
  for(let i=0;i<4;i++){
    await cards.nth(i).press('Enter');
    await cards.nth(i+4).press('Enter');
  }
  expect(await page.evaluate(()=>localStorage.getItem('gt-memory-quick-best'))).toBe('4');
  await expect(page.locator('#memory-record')).toHaveText('4');
  await expect(page.locator('#memory-status')).toContainText('1 jogada a mais');
});

test('Reflexo preserva o melhor tempo de outra aba e ainda aceita uma melhora real',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{Math.random=()=>0});
  const base=new Date('2026-12-08T18:00:00Z');
  await page.clock.install({time:base});
  await page.clock.pauseAt(new Date(+base+1000));
  await page.goto('/#gt-arcade');
  const start=page.locator('#arcade-start'),target=page.locator('#arcade-target');
  await start.press('Enter');
  await expect(target).toBeFocused();
  await target.press('Enter');
  await saveInOtherTab(page,'gt-reaction-best','250');
  for(const time of [300,200]){
    await start.press('Enter');
    await expect(target).toBeFocused();
    await page.clock.runFor(1200);
    await expect(target).toHaveText('AGORA!');
    await page.clock.runFor(time);
    await target.press('Enter');
    const best=String(Math.min(time,250));
    expect(await page.evaluate(()=>localStorage.getItem('gt-reaction-best'))).toBe(best);
    await expect(page.locator('#arcade-best')).toHaveText(best+' ms');
    await expect(page.locator('#arcade-status')).toContainText(time===300?'a 50 ms':'50 ms mais rápido');
  }
});

for(const failure of ['leitura','gravação'])test('falha de '+failure+': os jogos preservam os recordes e avisam que o resultado é temporário',async({page})=>{
  await page.setViewportSize({width:failure==='leitura'?1280:320,height:800});
  await page.addInitScript(failure=>{
    Math.random=()=>0.999999;
    const scores=['gt-memory-quick-best','gt-reaction-best'];
    localStorage.setItem(scores[0],failure==='leitura'?'4':'7');
    localStorage.setItem(scores[1],failure==='leitura'?'150':'99999');
    const get=Storage.prototype.getItem;
    window.readScores=()=>scores.map(key=>get.call(localStorage,key));
    const set=Storage.prototype.setItem;
    if(failure==='leitura')Storage.prototype.getItem=function(key){
      if(scores.includes(key))throw new DOMException('','SecurityError');
      return get.call(this,key);
    };
    else Storage.prototype.setItem=function(key,value){
      if(scores.includes(key))throw new DOMException('','QuotaExceededError');
      return set.call(this,key,value);
    };
  },failure);
  await page.goto('/#gt-memory');
  await page.locator('#memory-quick').press('Enter');
  const cards=page.locator('.memory-card');
  await cards.nth(0).press('Enter');
  await cards.nth(1).press('Enter');
  await page.locator('#memory-close-pair').press('Enter');
  for(let i=0;i<4;i++){
    await cards.nth(i).press('Enter');
    await cards.nth(i+4).press('Enter');
  }
  await expect(page.locator('#memory-record')).toHaveText('5');
  await page.locator('#arcade-start').press('Enter');
  const target=page.locator('#arcade-target');
  await expect(target).toHaveText('AGORA!');
  await target.press('Enter');
  await expect(page.locator('#arcade-score')).toContainText('ms');
  expect(await page.evaluate(()=>window.readScores())).toEqual(failure==='leitura'?['4','150']:['7','99999']);
  for(const id of ['memory-status','arcade-status']){
    const status=page.locator('#'+id);
    await expect.soft(status).toContainText('só nesta aba',{timeout:1000});
    await expect(status).not.toContainText('Novo recorde pessoal');
  }
});

for(const width of [320,390,1280])test('Arcade exibe novas marcas de outra aba sem reiniciar Memória em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.goto('/#gt-memory');
  await page.locator('#memory-quick').press('Enter');
  const card=page.locator('.memory-card').first();
  await card.press('Enter');
  const mark=await card.textContent();
  expect(mark).not.toBe('?');
  await saveInOtherTab(page,'gt-memory-quick-best','6');
  await expect(page.locator('#memory-record')).toHaveText('6',{timeout:2500});
  await saveInOtherTab(page,'gt-reaction-best','245');
  const best=page.locator('#arcade-best');
  await expect(best).toHaveText('245 ms');
  await expect(card).toHaveText(mark);
  await expect(page.locator('#memory-attempts')).toHaveText('0');
  await page.locator('#arcade-start').press('Enter');
  await expect(page.locator('#arcade-target')).toBeFocused();
  await page.keyboard.press('Escape');
  await saveInOtherTab(page,'gt-reaction-best','213');
  await expect(best).toHaveText('213 ms');
  await expect(page.locator('#arcade-score')).toHaveText('—');
  await expect(card).toHaveText(mark);
});
