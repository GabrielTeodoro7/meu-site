const {test,expect}=require('@playwright/test');
const networks={KICK:'https://kick.com/souoth',YouTube:'https://www.youtube.com/@ugabrielteodoro',Instagram:'https://www.instagram.com/ugabrielteodoro',TikTok:'https://www.tiktok.com/@ugabrielteodoro'};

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
