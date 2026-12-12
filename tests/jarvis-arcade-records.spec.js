const {test,expect}=require('@playwright/test');
async function open(page) {
  await page.goto('/');
  await page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'}).press('Enter');
  return page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
}
async function ask(dialog,question) {
  const field=dialog.getByLabel('Sua pergunta');
  await field.fill(question);
  await field.press('Enter');
  return dialog.locator('#gt-chat-log > p').last();
}

test('JARVIS shows device-only Arcade records on request and keeps record links local',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const network=[];
  page.on('request',r=>network.push([r.url(),r.method()]));
  await page.addInitScript(()=>{
    localStorage.setItem('gt-reaction-best','257');
    localStorage.setItem('gt-memory-best','9');
    localStorage.setItem('gt-memory-challenge-best','10');
  });
  const dialog=await open(page);
  await ask(dialog,'Quero jogar');
  await dialog.getByRole('button',{name:'Meus recordes'}).click();
  await expect(dialog.locator('#gt-chat-log > p').last()).toContainText('Reflexo: 257 ms; Memória Clássico: 9 jogadas; Memória Desafio: 10 jogadas');
  await page.evaluate(()=>localStorage.setItem('gt-memory-challenge-best','8'));
  const reply=await ask(dialog,'Qual o meu recorde do desafio?');
  await expect(reply).toContainText('Memória Desafio: 8 jogadas');
  await expect(reply).not.toContainText('257 ms');
  await expect(reply.getByRole('link')).toHaveAttribute('href','#gt-memory');
  expect(network.every(([url,method])=>method==='GET'&&new URL(url).origin===new URL(page.url()).origin&&!url.includes('257'))).toBe(true);
});

test('JARVIS never invents a score or displays invalid stored records',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('gt-reaction-best','0');
    localStorage.setItem('gt-memory-best','2');
    localStorage.setItem('gt-memory-challenge-best','Infinity');
  });
  const dialog=await open(page);
  await expect(await ask(dialog,'Qual meu melhor tempo?')).toContainText('Ainda não tem recorde de Reflexo');
  await expect(await ask(dialog,'Meus recordes de memória')).toContainText('Ainda não tem recorde de Memória Clássico ou Memória Desafio');
  await expect(dialog.locator('#gt-chat-log')).not.toContainText('Infinity');
});

test('JARVIS knows the short memory mode and its own record',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('gt-memory-quick-best','5'));
  const dialog=await open(page);
  await expect(await ask(dialog,'Como jogo o modo rápido?')).toContainText('Rápido tem 4 pares');
  const reply=await ask(dialog,'Qual é meu recorde no modo rápido?');
  await expect(reply).toContainText('Memória Rápido: 5 jogadas');
  await expect(reply.getByRole('link')).toHaveAttribute('href','#gt-memory');
});

test('JARVIS explains Acende o Palco and opens the playable game without revealing a solution',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const dialog=await open(page);
  await ask(dialog,'Quero jogar');
  await dialog.getByRole('button',{name:'Como jogo Acende o Palco?'}).press('Enter');
  const reply=dialog.locator('#gt-chat-log > p').last();
  await expect(reply).toContainText('acender as nove luzes');
  await expect(reply).toContainText('desafio do dia');
  await expect(reply).not.toContainText('Luz 5');
  const record=await ask(dialog,'Tem recorde?');
  await expect(record).toContainText('não guarda recordes');
  const link=record.getByRole('link',{name:'Jogar Acende o Palco'});
  await expect(link).toHaveAttribute('href','assets/arcade/palco/');
  await link.press('Enter');
  await expect(page.getByRole('heading',{name:'Acende o Palco'})).toBeVisible();
  await expect(page.getByRole('group',{name:'Luzes do palco'}).getByRole('button')).toHaveCount(9);
});
