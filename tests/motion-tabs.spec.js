const {test,expect}=require('@playwright/test');
for(const width of [320,390,1280]){
  test('pausa entre Creator e Pro sem religar outra aba em '+width,async({page,context})=>{
    await context.route('https://**/*',r=>r.abort());
    const pro=await context.newPage();
    for(const tab of [page,pro]){
      await tab.setViewportSize({width,height:800});
      await tab.emulateMedia({reducedMotion:'no-preference'});
      await tab.goto(tab===page?'/':'/pro.html');
      await expect(tab.locator('#anima')).toHaveText('Parar animação');
    }
    for(const [local,other] of [[page,pro],[pro,page]]){
      await other.locator('#anima').focus();
      await local.locator('#anima').press('Enter');
      await expect(other.locator('html')).toHaveAttribute('data-gt-motion','off',{timeout:2500});
      await expect(other.locator('#anima')).toHaveText('Ligar animação');
      await expect(other.locator('#gt-motion-pref')).not.toBeChecked();
      await expect(other.locator('#anima')).toBeFocused();
      await local.locator('#anima').press('Enter');
      await expect(local.locator('#anima')).toHaveText('Parar animação');
      await expect(other.locator('#anima')).toHaveText('Ligar animação');
      await other.locator('#anima').press('Enter');
      await expect(other.locator('#anima')).toHaveText('Parar animação');
    }
  });
}
