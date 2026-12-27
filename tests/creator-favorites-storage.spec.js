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
