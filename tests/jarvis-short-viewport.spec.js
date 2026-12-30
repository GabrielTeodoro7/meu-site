const {test,expect}=require('@playwright/test');
for(const [width,height] of [[320,280],[390,240]]){
  test('J.A.R.V.I.S. mantém a pergunta visível ao reduzir a altura: '+width,async({page})=>{
    await page.setViewportSize({width,height:640});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.route('https://**/*',route=>route.abort());
    await page.goto('/');
    await page.locator('#gt-bot').click();
    const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
    await dialog.getByText('Painel GT',{exact:true}).click();
    const input=dialog.getByLabel('Sua pergunta');
    await input.fill('Onde jogo Arcade?');
    await input.press('Enter');
    await input.fill('E qual é o recorde?');
    await expect(input).toBeFocused();
    await page.setViewportSize({width,height});
    await expect.poll(()=>input.evaluate(e=>{
      const r=e.getBoundingClientRect(),d=e.closest('dialog').getBoundingClientRect();
      return r.top>=d.top&&r.bottom<=d.bottom&&r.bottom<=innerHeight;
    })).toBe(true);
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('E qual é o recorde?');
    await input.press('Enter');
    await expect(dialog.locator('#gt-chat-log')).toContainText('E qual é o recorde?');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
}
