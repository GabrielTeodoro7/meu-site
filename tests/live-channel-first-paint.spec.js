const {test,expect}=require('@playwright/test');
const kick='https://kick.com/souoth';
const youtube='https://www.youtube.com/@ugabrielteodoro';
const tiktok='https://www.tiktok.com/@ugabrielteodoro';
const links=page=>page.getByRole('group',{name:'Canais oficiais de transmissão'});

test.describe('Ao vivo sem JavaScript',()=>{
  test.use({javaScriptEnabled:false});
  test('leva aos três canais mesmo em link direto',async({page})=>{
    await page.setViewportSize({width:320,height:700});
    await page.goto('/#aovivo');
    const live=links(page);
    await expect(live.getByRole('link',{name:/Assistir na KICK/})).toHaveAttribute('href',kick);
    await expect(live.getByRole('link',{name:/Abrir YouTube/})).toHaveAttribute('href',youtube);
    await expect(live.getByRole('link',{name:/TikTok/})).toHaveAttribute('href',tiktok);
    await expect(page.locator('#aovivo').getByRole('link')).toHaveCount(3);
    await expect(page.locator('#aovivo a[href="'+kick+'"]')).toHaveCount(1);
    await expect(page.locator('#live-status')).toHaveAttribute('data-live-phase','unknown');
    await expect(page.locator('iframe')).toHaveCount(0);
    await page.locator('#aovivo').focus();
    for(const url of [kick,youtube,tiktok]){
      await page.keyboard.press('Tab');
      await expect(live.locator('a[href="'+url+'"]')).toBeFocused();
    }
    await page.keyboard.press('Tab');
    await expect(live.getByRole('link',{name:/TikTok/})).not.toBeFocused();
    await expect(page.locator('#aovivo :focus')).toHaveCount(0);
  });
});

test('link de live mantém ordem e foco quando a configuração chega fora de ordem',async({page})=>{
  // Este cenário é sobre o teclado e a agenda, sem WebGL ou iframe de terceiros.
  await page.addInitScript(()=>localStorage.setItem('gt-motion-pref','off'));
  await page.route('https://player.kick.com/**',route=>route.abort());
  let liberar,avisar;
  const wait=new Promise(resolve=>liberar=resolve);
  const pedido=new Promise(resolve=>avisar=resolve);
  const config=url=>new URL(url).pathname==='/creator.json';
  await page.route(config,async route=>{
    avisar();
    await wait;
    await route.fulfill({json:{channels:{tiktok,kick,youtube},videos:[],nextLive:null}});
  });
  try{
    await page.goto('/',{waitUntil:'domcontentloaded'});
    await pedido;
    await page.locator('h1').press('Shift');
    await expect(page.locator('html')).toHaveClass(/quarto/);
    const link=links(page).getByRole('link',{name:/Assistir na KICK/});
    await expect(link).toBeVisible();
    const original=await link.elementHandle();
    // Isola a atualização da agenda do navegador ainda resolvendo um fragmento inicial.
    await page.locator('#aovivo').focus();
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    const chegada=page.waitForResponse(response=>config(response.url()));
    liberar();
    await (await chegada).finished();
    await expect(page.locator('#live-status')).toHaveText('Agenda a definir');
    await expect(links(page).getByRole('link')).toHaveCount(3);
    expect(await links(page).getByRole('link').evaluateAll(items=>items.map(item=>item.dataset.liveChannel))).toEqual(['kick','youtube','tiktok']);
    expect(await original.evaluate(el=>el.isConnected)).toBe(true);
    await expect(link).toBeFocused();
  }finally{liberar()}
});
