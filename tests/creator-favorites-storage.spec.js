const {test,expect}=require('@playwright/test');

test('favoritos avisam quando ficam só na aba',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{
    localStorage.setItem('gt-motion-pref','off');
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='gt-saved-v1')throw new DOMException('','QuotaExceededError');
      return set.call(this,key,value);
    };
  });
  await page.route('https://**/*',route=>route.abort());
  await page.route('**/creator.json',route=>route.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',route=>route.fulfill({json:[{title:'Uma resenha de teste',category:'resenha'}]}));
  await page.goto('/#conteudo');
  const favorite=page.getByRole('button',{name:'Salvar: Uma resenha de teste'});
  await favorite.press('Enter');
  await expect(favorite).toBeFocused();
  await expect(favorite).toHaveAttribute('aria-pressed','true');
  await expect(favorite).toHaveText('★ Salvo nesta aba');
  await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  const notice=page.locator('#conteudo').getByRole('status');
  await expect(notice).toHaveAttribute('aria-atomic','true');
  await expect(notice).toContainText('só nesta aba');
  await page.locator('[data-filter=salvos]').press('Enter');
  await expect(favorite).toBeVisible();
  await page.reload();
  await expect(favorite).toHaveAttribute('aria-pressed','false');
});

for(const mode of ['leitura bloqueada','JSON incompleto','formato desconhecido','alteração em outra aba']){
  test('preserva favoritos existentes com '+mode,async({page})=>{
    await page.setViewportSize({width:390,height:740});
    const before=mode==='JSON incompleto'?'["antigo"':mode==='formato desconhecido'?'{"itens":["antigo"]}':'["antigo"]';
    await page.addInitScript(({mode,before})=>{
      localStorage.setItem('gt-motion-pref','off');
      localStorage.setItem('gt-saved-v1',before);
      const get=Storage.prototype.getItem;
      window.originalFavorites=()=>get.call(localStorage,'gt-saved-v1');
      if(mode==='leitura bloqueada')Storage.prototype.getItem=function(k){
        if(k==='gt-saved-v1')throw new DOMException('','SecurityError');
        return get.call(this,k);
      };
    },{mode,before});
    await page.route('https://**/*',r=>r.abort());
    await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
    await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Novo corte',category:'resenha'}]}));
    await page.goto('/#conteudo');
    const save=page.getByRole('button',{name:'Salvar: Novo corte'});
    await expect(save).toBeVisible();
    if(mode==='alteração em outra aba')await page.evaluate(()=>{
      localStorage.setItem('gt-saved-v1','["antigo"');
      dispatchEvent(new StorageEvent('storage',{key:'gt-saved-v1',storageArea:localStorage}));
    });
    await save.press('Enter');
    expect(await page.evaluate(()=>window.originalFavorites())).toBe(mode==='alteração em outra aba'?'["antigo"':before);
    await expect(save).toHaveText('★ Salvo nesta aba');
    await expect(page.locator('#conteudo').getByRole('status')).toContainText('só nesta aba');
    await page.locator('[data-filter=salvos]').press('Enter');
    await expect(save).toBeVisible();
  });
}

for(const width of [320,390,1280]){
  test('limite de favoritos avisa no cartão e permite trocar um salvo em '+width,async({page})=>{
    await page.setViewportSize({width,height:780});
    const full=['|Anterior',...Array.from({length:499},(_,i)=>String(i))];
    await page.addInitScript(list=>{
      localStorage.setItem('gt-motion-pref','off');
      localStorage.setItem('gt-saved-v1',JSON.stringify(list));
    },full);
    await page.route('https://**/*',r=>r.abort());
    await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
    await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Anterior'},{title:'Novo'}]}));
    await page.goto('/');
    await expect(page.locator("#creator-results")).toHaveText(/^2 resultados$/);
    const next=page.getByRole('button',{name:'Salvar: Novo'});
    const old=page.getByRole('button',{name:'Salvar: Anterior'});
    const warning=page.locator('#creator-feed article').filter({has:next}).getByRole('alert');
    const list=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gt-saved-v1')));
    await expect(old).toHaveAttribute('aria-pressed','true');
    await next.press('Enter');
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-pressed','false');
    expect(await list()).toEqual(full);
    await expect(warning).toContainText(/500.*[Rr]emova/,{timeout:1500});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await old.press('Space');
    await expect(warning).toHaveCount(0);
    await next.press('Enter');
    await expect(next).toHaveAttribute('aria-pressed','true');
    expect(await list()).toEqual([...full.slice(1),'|Novo']);
  });
}

for(const width of [320,390,1280]){
  test('favoritos preservam a escolha antes do evento de outra aba em '+width,async({context,page})=>{
    await page.setViewportSize({width,height:780});
    await context.route('https://**/*',route=>route.abort());
    await context.route('**/creator.json',route=>route.fulfill({json:{channels:{},videos:[]}}));
    await context.route('**/posts.json',route=>route.fulfill({json:[{title:'Um'},{title:'Dois'}]}));
    // Simula uma aba que ainda não recebeu a notificação de mudanças.
    await page.addInitScript(()=>addEventListener('storage',e=>{
      if(e.key==='gt-saved-v1')e.stopImmediatePropagation();
    },true));
    const other=await context.newPage();
    for(const tab of [other,page]){
      await tab.goto('/#conteudo');
      await expect(tab.locator('#creator-results')).toHaveText('2 resultados');
    }
    const first=page.getByRole('button',{name:'Salvar: Um'});
    const second=page.getByRole('button',{name:'Salvar: Dois'});
    const list=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gt-saved-v1')));
    await other.getByRole('button',{name:'Salvar: Um'}).click();
    await expect.poll(list).toEqual(['|Um']);
    await expect(first).toHaveAttribute('aria-pressed','false');
    await second.press('Enter');
    expect(await list()).toEqual(['|Um','|Dois']);
    await expect(first).toHaveAttribute('aria-pressed','true');
    await expect(second).toBeFocused();
    await expect(other.getByRole("button",{name:"Salvar: Dois"})).toHaveAttribute("aria-pressed","true");
    await other.getByRole('button',{name:'Salvar: Um'}).click();
    await expect.poll(list).toEqual(['|Dois']);
    await first.press('Space');
    expect(await list()).toEqual(['|Dois']);
  });
}

for(const width of [320,390,1280])test('Voltar pelo histórico recupera favoritos mesmo sem evento storage em '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Primeiro'},{title:'Segundo'}]}));
  await page.goto('/#conteudo',{waitUntil:'networkidle'});
  const first=page.getByRole('button',{name:'Salvar: Primeiro'});
  const second=page.getByRole('button',{name:'Salvar: Segundo'});
  await expect(first).toHaveAttribute('aria-pressed','false');
  // Simula alterações feitas enquanto a página estava congelada.
  const restore=values=>page.evaluate(keys=>{
    localStorage.setItem('gt-saved-v1',JSON.stringify(keys));
    dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
  },values);
  await restore(['|Primeiro','|Segundo']);
  await expect(first).toHaveAttribute('aria-pressed','true',{timeout:2000});
  const savedFilter=page.locator("[data-filter=salvos]");
  await savedFilter.focus();
  await expect(savedFilter).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(savedFilter).toHaveAttribute("aria-pressed","true");
  await first.focus();
  await restore(['|Segundo']);
  await expect(first).toHaveCount(0);
  await expect(second).toBeFocused();
  await restore([]);
  await expect(page.locator('[data-filter=salvos]')).toBeFocused();
  await expect(second).toHaveCount(0);
});
