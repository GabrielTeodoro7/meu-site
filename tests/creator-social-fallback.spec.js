const {test,expect}=require('@playwright/test');
const redes={
  KICK:'https://kick.com/souoth',
  YouTube:'https://www.youtube.com/@ugabrielteodoro',
  Instagram:'https://www.instagram.com/ugabrielteodoro',
  TikTok:'https://www.tiktok.com/@ugabrielteodoro',
};
async function confira(atalhos){
  await expect(atalhos.getByRole('link')).toHaveCount(4);
  for(const [name,href] of Object.entries(redes))
    await expect(atalhos.getByRole('link',{name:name+' ↗',exact:true})).toHaveAttribute('href',href);
}

test.describe('Creator sem JavaScript',()=>{
  test.use({javaScriptEnabled:false});
  test('os quatro canais oficiais continuam acessíveis no topo e no fim',async({page})=>{
    await page.setViewportSize({width:320,height:700});
    await page.goto('/');
    await confira(page.getByRole('navigation',{name:'Redes sociais',exact:true}));
    await confira(page.getByRole('navigation',{name:'Redes do TH',exact:true}));
  });
});

test('agenda fora do ar não esconde redes e os filtros têm nome',async({page})=>{
  await page.route('**/creator.json',route=>route.fulfill({status:503}));
  await page.goto('/');
  await expect(page.locator('#live-status')).toHaveText('Agenda indisponível');
  await confira(page.getByRole('navigation',{name:'Redes sociais',exact:true}));
  const grupo=page.getByRole('group',{name:'Filtrar conteúdo'});
  await expect(grupo.getByRole('button',{name:'Tudo',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('ao receber os canais, não duplica atalhos nem tira o foco',async({page})=>{
  let liberar;
  const aguardando=new Promise(resolve=>liberar=resolve);
  await page.route('**/creator.json',async route=>{
    await aguardando;
    await route.fulfill({json:{
      channels:{youtube:'https://www.youtube.com/@canal-de-teste',tiktok:'https://www.tiktok.com/@ugabrielteodoro'},
      nextLive:null,videos:[]
    }});
  });
  try{
    await page.goto('/');
    const nav=page.getByRole('navigation',{name:'Redes sociais',exact:true});
    const yt=nav.getByRole('link',{name:'YouTube ↗',exact:true});
    await yt.focus();
    await expect(yt).toHaveAttribute('href',redes.YouTube);
    liberar();
    await expect(yt).toHaveAttribute('href','https://www.youtube.com/@canal-de-teste');
    await expect(yt).toBeFocused();
    await expect(nav.getByRole('link')).toHaveCount(4);
  }finally{liberar();}
});
