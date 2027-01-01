const {test,expect}=require('@playwright/test');

for(const width of [320,390,1280]){
  test('tema acompanha outras abas sem perder o foco em '+width,async({context,page})=>{
    await context.route('https://**/*',r=>r.abort());
    await page.setViewportSize({width,height:800});
    await page.emulateMedia({colorScheme:'light'});
    await page.goto('/');
    const pro=await context.newPage(),studio=await context.newPage();
    await pro.goto('/pro.html');
    await studio.goto('/admin.html');
    const button=page.locator('#theme-toggle');
    await button.focus();
    await pro.locator('#theme-toggle').evaluate(b=>{b.click();b.click()});
    for(const tab of [page,studio]){
      await expect(tab.locator('html')).toHaveAttribute('data-theme','dark',{timeout:2000});
      await expect(tab.locator('#theme-toggle')).toHaveAccessibleName(/^Tema: escuro/);
    }
    await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(pro.locator('#theme-toggle')).toHaveText('Tema: sistema');
    await studio.evaluate(()=>localStorage.setItem('gt-theme','dark'));
    await expect(button).toHaveText('Tema: escuro');
    await studio.evaluate(()=>localStorage.removeItem('gt-theme'));
    await expect(button).toHaveText('Tema: sistema');
    await expect(page.locator('html')).toHaveAttribute('data-theme','light');
    await page.emulateMedia({colorScheme:'dark'});
    await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
    expect(await page.evaluate(()=>localStorage.getItem('gt-theme'))).toBeNull();
  });
}

for(const width of [320,390,1280])test('cor de destaque entre Creator e Pro em '+width,async({context,page})=>{
  await context.route('https://**/*',r=>r.abort());
  const pro=await context.newPage();
  for(const tab of [page,pro]){
    await tab.setViewportSize({width,height:800});
    await tab.goto(tab===page?'/':'/pro.html');
    await tab.locator('#gt-customize').evaluate(b=>b.click());
    await tab.locator('#gt-accent').focus();
  }
  const check=async(tab,color)=>{
    await expect(tab.locator('html')).toHaveAttribute('data-accent',color,{timeout:1800});
    await expect(tab.locator('#gt-accent')).toHaveValue(color);
    await expect(tab.locator('#gt-accent')).toBeFocused();
  };
  await pro.locator('#gt-accent').selectOption('violet');
  await check(page,'violet');
  await page.locator('#gt-accent').selectOption('cyan');
  await check(pro,'cyan');
  await pro.evaluate(()=>localStorage.removeItem('gt-accent'));
  await check(page,'blue');
  await page.evaluate(()=>localStorage.setItem('gt-accent','invalid'));
  await check(pro,'amber');
  expect(await page.evaluate(()=>localStorage.getItem('gt-motion-pref'))).toBeNull();
});
