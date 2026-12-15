const {test,expect}=require('@playwright/test');
const networks={KICK:'https://kick.com/souoth',YouTube:'https://www.youtube.com/@ugabrielteodoro',Instagram:'https://www.instagram.com/ugabrielteodoro',TikTok:'https://www.tiktok.com/@gabrielteoodoro'};

test('TH identity, official channels and honest live state',async({page})=>{
  await page.goto('/');
  await expect(page).toHaveTitle('TH | Universo GT');
  await expect(page.getByRole('heading',{name:'Bem-vindo à resenha!'})).toBeVisible();
  for(const [name,href] of Object.entries(networks)){
    for(const id of ['creator-social','community-links']){
      await expect(page.locator('#'+id).getByRole('link',{name:name+' ↗',exact:true})).toHaveAttribute('href',href);
    }
  }
  await expect(page.getByRole('link',{name:'Assistir na KICK'})).toHaveAttribute('href',networks.KICK);
  await expect(page.locator('#live-status')).toHaveText('Agenda a definir');
  await expect(page.locator('#live-description')).toContainText('Confira o status no canal da KICK.');
  await page.getByRole('link',{name:'Ver clipes e bastidores'}).click();
  await expect(page.getByRole('link',{name:'Ver canal TH no YouTube'})).toHaveAttribute('href',networks.YouTube);
  await page.locator('#gt-bot').click();
  await expect(page.getByRole('dialog',{name:'J.A.R.V.I.S.'})).toBeVisible();
  const ask=page.getByLabel('Sua pergunta');
  for(const [name,href] of Object.entries(networks)){
    await ask.fill('Qual o '+name+' do TH?');
    await ask.press('Enter');
    await expect(page.locator('#gt-chat-log p').last().getByRole('link',{name:'Abrir '+name})).toHaveAttribute('href',href);
  }
});

for(const width of [360,768,1280]){
  test('the KICK section changes shot as you scroll at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/');
    const pose=()=>page.locator('.live-stage').evaluate(e=>getComputedStyle(e,'::before').transform);
    const scroll=offset=>page.locator('#aovivo').evaluate((e,n)=>scrollTo({top:e.getBoundingClientRect().top+scrollY-n,behavior:'instant'}),offset);
    await scroll(680);
    await expect(page.locator('html')).toHaveAttribute('data-creator-camera','');
    await expect.poll(pose).not.toBe('none');
    const before=await pose();
    await scroll(320);
    await expect.poll(pose).not.toBe(before);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(page.locator('html')).not.toHaveAttribute('data-creator-camera');
    const still=await pose();
    await scroll(500);
    await expect.poll(pose).toBe(still);
  });
}
