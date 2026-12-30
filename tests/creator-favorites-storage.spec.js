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
