const {test,expect}=require('@playwright/test');

test('visitor guide offers a short, local itinerary and loads only when asked',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const paths=[];
  page.on('request',r=>paths.push(new URL(r.url()).pathname));
  await page.goto('/',{waitUntil:'networkidle'});
  const launcher=page.getByRole('link',{name:'Por onde começar?'});
  expect(paths.some(x=>x.endsWith('/creator-guide.js'))).toBe(false);
  await launcher.focus();
  await launcher.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Seu rolê no GT'});
  await expect(dialog).toBeVisible();
  expect(paths.some(x=>x.endsWith('/creator-guide.js'))).toBe(true);
  await dialog.getByRole('button',{name:'Quero jogar'}).click();
  await expect(dialog.getByRole('heading',{name:'Uma pausa pra jogar'})).toBeFocused();
  await expect(dialog.getByRole('link')).toHaveCount(2);
  await dialog.getByRole('link',{name:/Memória de Sinais/}).click();
  await expect(page).toHaveURL(/#gt-memory$/);
  await expect(page.getByRole('heading',{name:'Memória de Sinais'})).toBeFocused();
  await expect(dialog).not.toBeVisible();
  await launcher.click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('link')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
});

test.describe('without JavaScript',()=>{
  test.use({javaScriptEnabled:false});
  test('guide link still reaches the native map',async({page})=>{
    await page.goto('/');
    await page.getByRole('link',{name:'Por onde começar?'}).click();
    await expect(page).toHaveURL(/#creator-map-title$/);
  });
});

async function openClips(page) {
  await page.goto('/',{waitUntil:'networkidle'});
  await page.getByRole('link',{name:'Por onde começar?'}).click();
  const dialog=page.getByRole('dialog',{name:'Seu rolê no GT'});
  await dialog.getByRole('button',{name:'Quero ver clipes'}).press('Enter');
  return dialog;
}

test('empty clips route offers official profile and on-site Arcade without contacting TikTok',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/creator.json',r=>r.fulfill({json:{
    channels:{tiktok:'https://www.tiktok.com/@gabrielteoodoro'},videos:[]
  }}));
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Publicação sem vídeo'}]}));
  const external=[];
  page.on('request',r=>{if(new URL(r.url()).hostname.endsWith('tiktok.com'))external.push(r.url())});
  const dialog=await openClips(page);
  await expect(dialog.getByRole('heading',{name:'Ainda não há clipes por aqui'})).toBeFocused();
  const profile=dialog.getByRole('link',{name:/Ver perfil no TikTok/});
  await expect(profile).toHaveAttribute('href','https://www.tiktok.com/@gabrielteoodoro');
  await expect(profile).toHaveAttribute('target','_blank');
  await expect(profile).toHaveAttribute('rel','noopener noreferrer');
  await dialog.getByRole('link',{name:'Jogar no GT Arcade'}).press('Enter');
  await expect(page).toHaveURL(/#gt-arcade$/);
  await expect(page.locator('#gt-arcade').getByRole('heading').first()).toBeFocused();
  expect(external).toEqual([]);
});

test('clips route uses the content section when a video is configured',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({json:{
    channels:{tiktok:'https://www.tiktok.com/@gabrielteoodoro'},
    videos:[{url:'https://youtu.be/abcdefghijk',title:'Vídeo de teste'}]
  }}));
  await page.setViewportSize({width:320,height:640});
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Post de texto',category:'resenha'}]}));
  await page.goto('/#conteudo',{waitUntil:'networkidle'});
  const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
  await search.fill('termo inexistente');
  await page.getByRole('button',{name:/Salvos/}).click();
  await page.getByRole('link',{name:'Por onde começar?'}).click();
  const dialog=page.getByRole('dialog',{name:'Seu rolê no GT'});
  await dialog.getByRole('button',{name:'Quero ver clipes'}).press('Enter');
  await expect(dialog.getByRole('heading',{name:'Clipes e canais'})).toBeFocused();
  await expect(dialog.getByRole('link',{name:/Ver perfil/})).toHaveCount(0);
  await dialog.getByRole('link',{name:'Ver só os vídeos'}).press('Enter');
  await expect(page).toHaveURL(/#conteudo$/);
  await expect(page.locator('#conteudo h2')).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(page.locator('[data-filter="videos"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#creator-feed').getByRole('heading',{name:'Vídeo de teste'})).toBeVisible();
  await expect(page.locator('#creator-feed').getByRole('heading',{name:'Post de texto'})).toHaveCount(0);
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('empty clips route without a valid TikTok profile offers only local destinations',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{tiktok:'https://fake.tiktok.com/@exemplo'},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  const dialog=await openClips(page);
  await expect(dialog.getByRole('link',{name:/Ver perfil/})).toHaveCount(0);
  await expect(dialog.getByRole('link',{name:'Passar na Resenha'})).toHaveAttribute('href','#resenha');
  await expect(dialog.getByRole('link',{name:'Jogar no GT Arcade'})).toHaveAttribute('href','#gt-arcade');
});

test('clips route does not claim an empty catalog when data is unavailable',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({status:503,body:'Unavailable'}));
  const dialog=await openClips(page);
  await expect(dialog.getByRole('heading',{name:'Clipes e canais'})).toBeFocused();
  await expect(dialog.getByRole('heading',{name:'Ainda não há clipes por aqui'})).toHaveCount(0);
});


test('clips route takes a video linked in a post into account',async({page})=>{
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[{title:'Short de teste',url:'https://youtu.be/abcdefghijk'}]}));
  const dialog=await openClips(page);
  await expect(dialog.getByRole('link',{name:'Ver só os vídeos'})).toHaveAttribute('href','#conteudo');
});

test('Me surpreenda avoids repeating the current route and marks the selected button',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.addInitScript(()=>{Math.random=()=>0});
  await page.route('**/creator.json',r=>r.fulfill({json:{channels:{},videos:[]}}));
  await page.route('**/posts.json',r=>r.fulfill({json:[]}));
  await page.goto('/',{waitUntil:'networkidle'});
  const launch=page.getByRole('link',{name:'Por onde começar?'});
  await launch.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Seu rolê no GT'});
  const random=dialog.getByRole('button',{name:'Me surpreenda',exact:true});
  const games=dialog.getByRole('button',{name:'Quero jogar',exact:true});
  const clips=dialog.getByRole('button',{name:'Quero ver clipes',exact:true});
  await random.press('Enter');
  await expect(dialog.getByRole('heading',{name:'Uma pausa pra jogar'})).toBeFocused();
  await expect(games).toHaveAttribute('aria-pressed','true',{timeout:1000});
  await expect(dialog.locator('[aria-pressed="true"]')).toHaveCount(1);
  await random.press('Enter');
  await expect(clips).toHaveAttribute('aria-pressed','true');
  await expect(games).toHaveAttribute('aria-pressed','false');
  await expect(dialog.getByRole('heading',{name:'Ainda não há clipes por aqui'})).toBeFocused();
  await random.press('Enter');
  await expect(dialog.getByRole('button',{name:'Quero conhecer o GT'})).toHaveAttribute('aria-pressed','true');
  await expect(dialog.getByRole('heading',{name:'Um pouco além da tela'})).toBeFocused();
  await random.press('Enter');
  await expect(dialog.getByRole('button',{name:'Quero explorar a fé'})).toHaveAttribute('aria-pressed','true');
  await expect(dialog.getByRole('heading',{name:'Fé católica no GT'})).toBeFocused();
  await random.press('Enter');
  await expect(games).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('Escape');
  await expect(launch).toBeFocused();
  await launch.press('Enter');
  await expect(dialog.locator('[aria-pressed="true"]')).toHaveCount(0);
});

test('the guide stays closed if the reader moves on while it loads',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  let requested=0;
  await page.route('**/creator-guide.js?*',async route=>{requested++;await gate;return route.continue()});
  try{
    await page.goto('/#conteudo');
    const launcher=page.getByRole('link',{name:'Por onde começar?'});
    const search=page.getByRole('searchbox',{name:'Buscar conteúdo'});
    const dialog=page.getByRole('dialog',{name:'Seu rolê no GT'});
    await launcher.press('Enter');
    await expect.poll(()=>requested).toBe(1);
    await search.fill('resenha');
    const response=page.waitForResponse(r=>r.url().includes('/creator-guide.js?')&&r.ok());
    release();
    await response;
    await expect(launcher).not.toHaveAttribute('aria-busy','true');
    await expect(dialog).toBeHidden();
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('resenha');
    await expect(page).toHaveURL(/#conteudo$/);
    await launcher.press('Enter');
    await expect(dialog).toBeVisible();
    expect(requested).toBe(1);
  }finally{release()}
});
