const {test,expect}=require('@playwright/test');

test('Modo Pro com movimento reduzido não espera a folha das fotos para abrir',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  let release,arrived;
  const gate=new Promise(r=>release=r),requested=new Promise(r=>arrived=r);
  await page.route('**/assets/pro/fotos.css?*',async r=>{arrived();await gate;await r.continue()});
  try{
    await page.goto('/pro.html',{waitUntil:'commit'});
    await requested;
    await expect(page.getByRole('button',{name:'Ligar animação'})).toBeVisible({timeout:2500});
    await expect(page.getByRole('link',{name:'Currículo (PDF)'}).first()).toBeInViewport();
    await expect(page.locator('.capa')).toHaveCount(0);
    await page.locator('#gt-customize').click({timeout:2500});
    await expect(page.locator('#gt-prefs')).toBeVisible();
    await page.getByRole('button',{name:'Concluir'}).click();
    release();
    await expect(page.locator('.capa')).toHaveCount(4);
  }finally{release()}
});

test('Modo Pro sem folha das fotos mantém os projetos sem quadros vazios',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  await page.route('**/assets/pro/fotos.css?*',r=>r.abort('failed'));
  await page.goto('/pro.html',{waitUntil:'networkidle'});
  await expect(page.getByRole('button',{name:'Ligar animação'})).toBeVisible();
  await expect(page.locator('.capa,.foto')).toHaveCount(0);
  await page.goto('/pro.html#projeto-pedeon');
  await expect(page.locator('#projeto-pedeon')).toBeInViewport();
  await page.locator('.pede .study').scrollIntoViewIfNeeded();
  await expect.poll(()=>page.locator('.pede .tela img').evaluateAll(imgs=>imgs.filter(i=>i.naturalWidth>0).length)).toBe(4);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});

test('pausa continua disponível se a folha falha e recupera na próxima tentativa',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  let calls=0;
  await page.route('**/assets/pro/fotos.css?*',r=>++calls===1?r.abort('failed'):r.continue());
  await page.goto('/pro.html');
  await page.getByRole('button',{name:'Parar animação'}).click();
  await expect(page.getByRole('button',{name:'Ligar animação'})).toBeVisible();
  await expect(page.locator('.capa')).toHaveCount(0);
  await expect(page.getByRole('status').filter({hasText:'Fotos indisponíveis'})).toBeVisible();
  expect(calls).toBe(1);
  await page.getByRole('button',{name:'Ligar animação'}).click();
  await expect(page.getByRole('button',{name:'Parar animação'})).toBeVisible();
  await page.getByRole('button',{name:'Parar animação'}).click();
  await expect(page.getByRole('button',{name:'Ligar animação'})).toBeVisible();
  await expect(page.locator('.capa')).toHaveCount(4);
  expect(calls).toBeGreaterThanOrEqual(2);
});

test('link direto mantém o título quando o modo em fotos chega depois',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  let release,arrived;
  const gate=new Promise(r=>release=r),requested=new Promise(r=>arrived=r);
  await page.route('**/assets/pro/fotos.css?*',async r=>{arrived();await gate;await r.continue()});
  try{
    await page.goto('/pro.html#projeto-aprimore',{waitUntil:'domcontentloaded'});
    await requested;
    const heading=page.locator('#projeto-aprimore');
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    release();
    await expect(page.locator('.capa')).toHaveCount(4);
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    await expect(page).toHaveURL(/#projeto-aprimore$/);
  }finally{release()}
});

test('folha das fotos expirada não monta quadros ao chegar tarde',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  await page.clock.install();
  let release,arrived,done;
  const gate=new Promise(r=>release=r),requested=new Promise(r=>arrived=r),finished=new Promise(r=>done=r);
  await page.route('**/assets/pro/fotos.css?*',async r=>{arrived();await gate;try{await r.continue()}catch{}finally{done()}});
  try{
    await page.goto('/pro.html#projeto-pedeon',{waitUntil:'domcontentloaded'});
    await requested;
    await expect(page.getByRole('button',{name:'Ligar animação'})).toBeVisible();
    await page.clock.fastForward(8500);
    await expect(page.locator('html')).toHaveAttribute('data-fotos','falhou');
    await expect(page.locator('.capa')).toHaveCount(0);
    release();await finished;
    await page.clock.fastForward(200);
    await expect(page.locator('.capa')).toHaveCount(0);
    await expect(page.locator('#projeto-pedeon')).toBeInViewport();
  }finally{release()}
});

test('a folha tardia não muda a equipe que o visitante escolheu',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://api.github.com/**',r=>r.fulfill({json:[]}));
  let release,arrived;
  const gate=new Promise(r=>release=r),requested=new Promise(r=>arrived=r);
  await page.route('**/assets/pro/fotos.css?*',async r=>{arrived();await gate;await r.continue()});
  try{
    await page.goto('/pro.html#projeto-deu-bicho',{waitUntil:'domcontentloaded'});
    await requested;
    const crew=page.locator('.crew');
    await crew.getByRole('radio',{name:'2',exact:true}).check();
    await expect(crew.getByRole('radio',{name:'2',exact:true})).toBeChecked();
    release();
    await expect(page.locator('.capa')).toHaveCount(4);
    await expect(crew.getByRole('radio',{name:'2',exact:true})).toBeChecked();
  }finally{release()}
});
