const {test,expect}=require('@playwright/test');

test('memory game fits a small phone and supports keyboard play',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{Math.random=()=>0.999999;});
  await page.goto('/');
  await page.locator('#memory-start').click();
  const board=page.getByRole('group',{name:'Cartas de memória'});
  const cards=board.getByRole('button');
  await expect(cards).toHaveCount(12);
  await expect(cards.first()).toBeFocused();
  const boxes=await cards.evaluateAll(elements=>elements.map(el=>{const {left,right,width,height}=el.getBoundingClientRect();return [left,right,width,height];}));
  expect(boxes.every(([left,right,width,height])=>left>=0&&right<=320&&width>=44&&height>=44)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(cards.first()).toHaveAttribute('aria-label','Carta 1, Ao vivo');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  const close=page.locator('#memory-close-pair');
  await expect(close).toBeFocused();
  await expect(page.locator('#memory-status')).toContainText('Não formam um par');
  await page.keyboard.press('Enter');
  await expect(cards.nth(1)).toBeFocused();
  await expect(cards.first()).toHaveAttribute('aria-label','Carta 1, fechada');
  await expect(page.locator('#memory-attempts')).toHaveText('1');
});

test('memory game keeps the best local result without losing it on restart',async({page})=>{
  await page.addInitScript(()=>{Math.random=()=>0.999999;});
  await page.goto('/');
  await page.locator('#memory-start').click();
  const cards=page.locator('#gt-memory .memory-card');
  for(let i=0;i<6;i++){
    await cards.nth(i).click();
    await cards.nth(i+6).click();
  }
  await expect(page.locator('#memory-status')).toContainText('6 jogadas. Novo recorde pessoal');
  await expect(page.locator('#memory-record')).toHaveText('6');
  await page.locator('#memory-start').click();
  await expect(page.locator('#memory-attempts')).toHaveText('0');
  await expect(cards.first()).toHaveAttribute('aria-label','Carta 1, fechada');
  await page.reload();
  // O jogo só carrega perto da tela, e o navegador nem sempre devolve a rolagem depois de recarregar.
  await page.mouse.wheel(0,40);
  await expect(page.locator('html')).toHaveClass(/quarto/);
  await page.locator('#gt-memory').evaluate(el=>el.scrollIntoView());
  await expect(page.locator('#memory-record')).toHaveText('6');
});

test('eight-pair challenge fits mobile, completes, and saves its own best result',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{
    Math.random=()=>0.999999;
    if(!sessionStorage.getItem('memory-test-seeded')){
      localStorage.setItem('gt-memory-best','7');
      sessionStorage.setItem('memory-test-seeded','yes');
    }
  });
  await page.goto('/#gt-memory');
  const mode=page.getByRole('button',{name:'Desafio · 8 pares'});
  await mode.press('Enter');
  const cards=page.getByRole('group',{name:'Cartas de memória'}).getByRole('button');
  await expect(cards).toHaveCount(16);
  await expect(cards.first()).toBeFocused();
  await expect(page.locator('#memory-record-label')).toHaveText('Melhor no Desafio');
  await expect(page.locator('#memory-record')).toHaveText('—');
  const fits=await cards.evaluateAll(els=>els.every(el=>{
    const r=el.getBoundingClientRect();
    return r.left>=0&&r.right<=innerWidth&&r.width>=44&&r.height>=44;
  }));
  expect(fits).toBe(true);
  for(let i=0;i<8;i++){
    await cards.nth(i).click();
    await cards.nth(i+8).click();
  }
  await expect(page.locator('#memory-status')).toContainText('8 jogadas. Novo recorde pessoal');
  await expect(page.locator('#memory-record')).toHaveText('8');
  expect(await page.evaluate(()=>localStorage.getItem('gt-memory-best'))).toBe('7');
  await page.reload();
  await page.locator('#gt-memory').evaluate(el=>el.scrollIntoView());
  await expect(page.locator('#memory-record')).toHaveText('7');
  await mode.press('Enter');
  await expect(page.locator('#memory-record')).toHaveText('8');
  await page.locator('#memory-start').press('Enter');
  await expect(cards).toHaveCount(12);
  await expect(page.locator('#memory-record')).toHaveText('7');
});

test('memory resources stay off the cold page and a failed load can be retried',async({page})=>{
  let loads=0;
  await page.route('**/arcade-memory.js?*',route=>
    ++loads===1 ? route.fulfill({status:503,body:'Unavailable'}) : route.continue()
  );
  await page.goto('/',{waitUntil:'networkidle'});
  expect(loads).toBe(0);
  const start=page.locator('#memory-start');
  await start.press('Enter');
  await expect(page.locator('#memory-status')).toContainText('não carregou');
  await start.press('Enter');
  await expect(page.locator('.memory-card')).toHaveCount(12);
  expect(loads).toBe(2);
});

for(const width of [320,390]){
  test('memory card stays tappable beside the default JARVIS dock at '+width+'px',async({browser})=>{
    const page=await browser.newPage({viewport:{width,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    try{
      await page.goto('/#gt-memory');
      await page.locator('#memory-challenge').tap();
      const card=page.locator('.memory-card').nth(3);
      const jarvis=page.locator('#gt-bot');
      await expect(jarvis).toBeVisible();
      const pos=await card.evaluate(el=>{
        const bot=document.getElementById('gt-bot');
        const dock=bot.getBoundingClientRect();
        const y=dock.top+dock.height/2;
        const box=el.getBoundingClientRect();
        window.scrollBy({top:box.top+box.height/2-y,behavior:'instant'});
        const r=el.getBoundingClientRect();
        const x=r.right-7;
        return {x,y,width:r.width,cardAtPoint:el.contains(document.elementFromPoint(x,y)),
          aligned:y>=r.top&&y<=r.bottom};
      });
      expect(pos.aligned).toBe(true);
      expect(pos.width).toBeGreaterThanOrEqual(44);
      expect(pos.cardAtPoint).toBe(true);
      await page.touchscreen.tap(pos.x,pos.y);
      await expect(card).toHaveAttribute('data-state','shown');
      await expect(page.locator('#gt-chat')).not.toBeVisible();
    }finally{await page.close()}
  });
}

test('a delayed memory round does not steal keyboard focus after the visitor moves on',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let release, finished;
  const gate=new Promise(resolve=>{release=resolve;});
  const delivered=new Promise(resolve=>{finished=resolve;});
  await page.route('**/arcade-memory.js?*',async route=>{
    await gate;
    await route.continue();
    finished();
  });
  await page.goto('/#gt-memory');
  const quick=page.locator('#memory-quick');
  const next=page.locator('#memory-challenge');
  const cards=page.locator('.memory-card');
  await quick.press('Enter');
  // Let the Arcade bootstrap finish first. Leaving during that stage can
  // legitimately cancel the request before the memory module is requested.
  await expect(page.locator('#memory-status')).toHaveText('Carregando Memória de Sinais…');
  await page.keyboard.press('Tab');
  await expect(next).toBeFocused();
  release();
  await delivered;
  await expect(page.locator('#memory-status')).toHaveText('Pronto. Escolha um modo para jogar.');
  await expect(next).toBeFocused();
  await expect(cards).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(cards).toHaveCount(16);
  await expect(cards.first()).toBeFocused();
});
