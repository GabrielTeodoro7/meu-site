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
    await expect(page.locator('#live-status')).toHaveAttribute('data-live-phase','unknown');
    await expect(page.locator('iframe')).toHaveCount(0);
  });
});

test('link de live mantém foco quando a configuração chega depois',async({page})=>{
  let liberar;
  const wait=new Promise(resolve=>liberar=resolve);
  await page.route('**/creator.json',async route=>{
    await wait;
    await route.fulfill({json:{channels:{kick,youtube,tiktok},videos:[],nextLive:null}});
  });
  try{
    await page.goto('/#aovivo');
    const link=links(page).getByRole('link',{name:/Assistir na KICK/});
    await expect(link).toBeVisible();
    await link.focus();
    await expect(link).toBeFocused();
    liberar();
    await expect(page.locator('#live-status')).toHaveText('Agenda a definir');
    await expect(links(page).getByRole('link')).toHaveCount(3);
    await expect(link).toBeFocused();
  }finally{liberar()}
});
