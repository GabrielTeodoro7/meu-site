const {test,expect}=require('@playwright/test');

test('JARVIS apresenta DEU BICHO sem confundir GATEON Games com PedeON ou Arcade',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://**/*',r=>r.abort());
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta'),reply=dialog.locator('#gt-chat-log p').last();
  async function ask(q){await input.fill(q);await input.press('Enter')}
  await ask('O que é o DEU BICHO?');
  await expect(reply).toContainText('HappyMart');
  await expect(reply).toContainText('Unreal Engine 5.5');
  await expect(reply).toContainText('em desenvolvimento');
  await expect(reply.getByRole('link',{name:'Ver DEU BICHO! no Modo Pro'})).toHaveAttribute('href','pro.html#projeto-deu-bicho');
  await ask('Quantos jogadores?');
  await expect(reply).toContainText('um a quatro jogadores');
  await expect(reply).toContainText('sem bots');
  await ask('Quantos podem jogar?');
  await expect(reply).toContainText('um a quatro jogadores');
  await ask('Quantos itens?');
  await expect(reply).toContainText('regra de meta e ameaça');
  await ask('Já dá para baixar?');
  await expect(reply).toContainText('versão pública confirmada');
  await expect(reply).toContainText('não tenho');
  await ask('O que é a GATEON Games?');
  await expect(reply).toContainText('DEU BICHO!');
  await expect(reply).not.toContainText('restaurantes');
  await ask('Quando é a live de DEU BICHO!');
  await expect(reply.getByRole('link',{name:'Abrir Ao Vivo'})).toHaveAttribute('href','#aovivo');
  await expect(reply).not.toContainText('versão pública confirmada');
  await ask('Quero jogar Reflexo');
  await expect(reply.getByRole('link',{name:'Abrir o Arcade'})).toBeVisible();
});

test('o quarto projeto aparece entre as opções e leva ao estudo correto',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://**/*',r=>r.abort());
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta');
  await input.fill('Me mostra os projetos');await input.press('Enter');
  const choice=dialog.getByRole('button',{name:'DEU BICHO!',exact:true});
  await expect(choice).toBeVisible({timeout:1800});
  const options=dialog.locator('#gt-chat-log .gt-chat-choices button');
  await expect(options).toHaveCount(4);
  // A abertura do painel pode estar terminando; avalie os alvos em tamanho real.
  await expect.poll(()=>options.evaluateAll(buttons=>buttons.every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height>=44}))).toBe(true);
  await choice.click();
  await dialog.getByRole('link',{name:'Ver DEU BICHO! no Modo Pro'}).press('Enter');
  await expect(page).toHaveURL(/pro\.html#projeto-deu-bicho$/);
  await expect(page.locator('#projeto-deu-bicho')).toBeFocused();
  await expect(page.locator('#projeto-deu-bicho')).toBeInViewport();
});

test('JARVIS explica a marca GATEON sem apresentar uma empresa já lançada',async({page})=>{
  // O fluxo de perguntas é independente da cena WebGL.
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://**/*',r=>r.abort());
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta'),reply=dialog.locator('#gt-chat-log p').last();
  await input.fill('O que é a GATEON?');await input.press('Enter');
  await expect(reply).toContainText('marca empresarial em construção');
  await expect(reply).toContainText('GATEON Games');
  await expect(reply.getByRole('link',{name:'Ver projetos da GATEON'})).toHaveAttribute('href','pro.html#projetos');
  await reply.getByRole('button',{name:'PedeON',exact:true}).click();
  await expect(reply.getByRole('link',{name:'Ver PedeON no Modo Pro'})).toBeVisible();
});
