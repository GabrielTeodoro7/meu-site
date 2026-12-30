const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');

// Atualize o hash CSP se o inicializador inline mudar. Ele decide filme/fotos
// antes da primeira pintura, preserva a escolha explícita mesmo com movimento reduzido,
// evita baixar a arte substituta enquanto o boneco carrega e aplica a folha de fotos
// antes de medir o layout das âncoras. Os comentários ficam fora do pacote público.

for(const preference of ['off','sempre']){
  test(`Modo Pro mantém a preferência ${preference} e bloqueia scripts inline inesperados`,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.route('https://**/*',route=>route.abort());
    await page.addInitScript(value=>localStorage.setItem('gt-motion-pref',value),preference);
    const html=await fs.readFile('pro.html','utf8');
    await page.route(url=>url.pathname==='/pro.html',route=>route.fulfill({
      contentType:'text/html',
      body:html.replace('</head>','<script>window.gtProPolicyMarker=true</script></head>')
    }));
    await page.goto('/pro.html',{waitUntil:'domcontentloaded'});
    expect(await page.evaluate(()=>typeof window.gtAnima)).toBe('function');
    expect(await page.evaluate(()=>window.gtAnima())).toBe(preference==='sempre');
    await expect(page.locator('#anima')).toHaveText(preference==='sempre'?'Parar animação':'Ligar animação');
    if(preference==='off')await expect(page.locator('#fotos-css')).toHaveAttribute('href',/fotos\.css/);
    await page.locator('#gt-customize').click();
    await expect(page.getByRole('checkbox',{name:'Ativar animações'})).toBeVisible();
    expect(await page.evaluate(()=>window.gtProPolicyMarker===true)).toBe(false);
  });
}
