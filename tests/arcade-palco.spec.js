const {test,expect}=require('@playwright/test');

test('Acende o Palco opens from Arcade without any first-load game requests',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const requests=[];
  page.on('request',request=>requests.push(new URL(request.url()).pathname));
  await page.goto('/#gt-arcade',{waitUntil:'networkidle'});
  expect(requests.some(path=>path.includes('/assets/arcade/palco/'))).toBe(false);
  await page.getByRole('link',{name:'Jogar Acende o Palco'}).press('Enter');
  await expect(page.getByRole('heading',{name:'Acende o Palco'})).toBeVisible();
  const board=page.getByRole('group',{name:'Luzes do palco'});
  const lamps=board.getByRole('button');
  await expect(lamps).toHaveCount(9);
  const boxes=await lamps.evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
  expect(boxes.every(r=>r.left>=0&&r.right<=320&&r.width>=44&&r.height>=44)).toBe(true);
  await expect(lamps.nth(4)).toHaveAttribute('aria-pressed','false');
  await expect(lamps.first()).toHaveAttribute('aria-pressed','true');
  await lamps.nth(4).press('Enter');
  await expect(page.getByRole('status')).toContainText('Palco aceso em 1 jogada.');
  await expect(lamps.nth(4)).toBeFocused();
  await expect(board.locator('button[aria-pressed="true"]')).toHaveCount(9);
  await lamps.nth(4).press('Enter');
  await expect(page.getByRole('status')).toContainText('Palco aceso em 1 jogada.');
  await page.getByRole('button',{name:'Recomeçar'}).press('Enter');
  await expect(board.locator('button[aria-pressed="true"]')).toHaveCount(4);
  await page.getByRole('link',{name:'Voltar ao Arcade'}).press('Enter');
  await expect(page.locator('#gt-arcade')).toBeVisible();
});

for(const [name,steps] of [['Ensaio',[0,4,8]],['Show',[0,2,4,6,8]]]){
  test(name+' has a solvable board and keeps its controls usable',async({page})=>{
    await page.goto('/assets/arcade/palco/');
    await page.getByRole('button',{name,exact:true}).press('Enter');
    const lamps=page.getByRole('group',{name:'Luzes do palco'}).getByRole('button');
    await lamps.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(lamps.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(lamps.nth(4)).toBeFocused();
    for(const step of steps)await lamps.nth(step).press('Enter');
    await expect(page.getByRole('status')).toHaveText('Palco aceso em '+steps.length+' jogadas.');
  });
}

test('Acende o Palco can undo moves without resetting the challenge',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto('/assets/arcade/palco/');
  const undo=page.getByRole('button',{name:'Desfazer jogada'});
  const status=page.getByRole('status');
  const lamps=page.getByRole('group',{name:'Luzes do palco'}).getByRole('button');
  await expect(undo).toBeDisabled();
  await expect(undo).toHaveCSS('min-height','44px');
  const rect=await undo.boundingBox();
  expect(rect.x>=0&&rect.x+rect.width<=320).toBe(true);
  const board=()=>lamps.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-pressed')));
  const initial=await board();
  await lamps.nth(4).press('Enter');
  await expect(status).toHaveText('Palco aceso em 1 jogada.');
  await expect(undo).toBeEnabled();
  await undo.press('Enter');
  await expect(undo).toBeFocused();
  await expect(undo).toBeDisabled();
  await expect(status).toContainText('Jogada desfeita.');
  expect(await board()).toEqual(initial);
  await page.getByRole('button',{name:'Ensaio',exact:true}).press('Enter');
  const ensaio=await board();
  await lamps.nth(0).press('Space');
  const oneMove=await board();
  await lamps.nth(2).press('Enter');
  await undo.press('Enter');
  expect(await board()).toEqual(oneMove);
  await expect(status).toContainText('1 jogada.');
  await undo.press('Enter');
  expect(await board()).toEqual(ensaio);
  await expect(status).toContainText('0 jogadas.');
  await page.keyboard.press('Enter');
  expect(await board()).toEqual(ensaio);
  await expect(page.getByRole('button',{name:'Ensaio',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('Acende o Palco changes the daily board at midnight in Brasília',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.clock.setFixedTime(new Date('2026-12-13T02:59:00Z'));
  await page.goto('/assets/arcade/palco/');
  const daily=page.getByRole('button',{name:'Desafio do dia'});
  const label=page.locator('#daily-date');
  const best=page.locator('#daily-best');
  const lamps=page.getByRole('group',{name:'Luzes do palco'}).getByRole('button');
  const board=()=>lamps.evaluateAll(nodes=>nodes.reduce((bits,node,index)=>bits|(node.getAttribute('aria-pressed')==='true'?1<<index:0),0));
  await daily.press('Enter');
  await expect(label).toContainText('12/12/2026');
  await expect(daily).toBeFocused();
  const today=await board();
  expect(today).not.toBe(511);
  await page.reload();
  await daily.press('Enter');
  expect(await board()).toBe(today);
  await lamps.first().press('Enter');
  await page.clock.setFixedTime(new Date('2026-12-13T03:01:00Z'));
  await page.getByRole('button',{name:'Recomeçar'}).press('Enter');
  expect(await board()).toBe(today);
  await expect(label).toContainText('12/12/2026');
  await daily.press('Enter');
  await expect(label).toContainText('13/12/2026');
  await expect(best).toBeHidden();
  const tomorrow=await board();
  expect(tomorrow).not.toBe(today);
  const solution=solveDailyBoard(tomorrow);
  const play=async(extra)=>{
    if(extra)for(let i=0;i<2;i++)await lamps.first().press('Enter');
    for(const index of solution)await lamps.nth(index).press('Enter');
  };
  const reset=page.getByRole('button',{name:'Recomeçar'});
  await play(true);
  await expect(best).toHaveText('Melhor resultado nesta data: 6 jogadas.');
  await reset.press('Enter');
  await play(false);
  await expect(page.getByRole('status')).toContainText('Palco aceso em 4 jogadas.');
  await expect(best).toHaveText('Melhor resultado nesta data: 4 jogadas.');
  await reset.press('Enter');
  await play(true);
  await expect(page.getByRole('status')).toContainText('Palco aceso em 6 jogadas.');
  await expect(best).toHaveText('Melhor resultado nesta data: 4 jogadas.');
  await page.reload();
  await daily.press('Enter');
  await expect(best).toHaveText('Melhor resultado nesta data: 4 jogadas.');
  await page.clock.setFixedTime(new Date('2026-12-14T03:01:00Z'));
  await daily.press('Enter');
  await expect(best).toBeHidden();
  await page.getByRole('button',{name:'Show',exact:true}).press('Enter');
  await expect(label).toBeHidden();
  await expect(best).toBeHidden();
});

function solveDailyBoard(board){
  const flips=[11,23,38,89,186,308,200,464,416];
  for(let pick=1;pick<512;pick++){
    const choices=flips.map((_,index)=>index).filter(index=>pick&(1<<index));
    if(choices.length===4&&choices.reduce((bits,index)=>bits^flips[index],board)===511)return choices;
  }
  throw new Error('Missing solution to daily challenge');
}

test('The daily best works for the current session when saving is blocked',async({page})=>{
  await page.addInitScript(()=>{
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='gt-palco-daily-best-v1')throw new DOMException('Blocked','QuotaExceededError');
      return original.call(this,key,value);
    };
  });
  await page.clock.setFixedTime(new Date('2026-12-13T14:00:00Z'));
  await page.goto('/assets/arcade/palco/');
  await page.getByRole('button',{name:'Desafio do dia'}).press('Enter');
  const lamps=page.getByRole('group',{name:'Luzes do palco'}).getByRole('button');
  const board=await lamps.evaluateAll(nodes=>nodes.reduce((bits,node,index)=>bits|(node.getAttribute('aria-pressed')==='true'?1<<index:0),0));
  for(const index of solveDailyBoard(board))await lamps.nth(index).press('Enter');
  await expect(page.getByRole('status')).toContainText('Palco aceso em 4 jogadas.');
  await page.getByRole('button',{name:'Recomeçar'}).press('Enter');
  await expect(page.locator('#daily-best')).toHaveText('Melhor resultado nesta data: 4 jogadas.');
});

test('holding Enter does not repeat a lamp move or undo in Acende o Palco',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto('/assets/arcade/palco/');
  await page.getByRole('button',{name:'Ensaio',exact:true}).press('Enter');
  const lamp=page.getByRole('button',{name:'Luz 1',exact:true});
  const undo=page.getByRole('button',{name:'Desfazer'});
  const status=page.getByRole('status');
  await lamp.focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(status).toContainText('1 jogada.');
  await lamp.press('Enter');
  await expect(status).toContainText('2 jogadas.');
  await undo.focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(status).toContainText('1 jogada.');
  await expect(undo).toBeFocused();
});

test('Acende o Palco distinguishes lit lamps in forced-colors mode',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({forcedColors:'active'});
  await page.goto('/assets/arcade/palco/');
  const lamps=page.getByRole('group',{name:'Luzes do palco'}).getByRole('button');
  const center=lamps.nth(4),corner=lamps.first();
  const indicator=lamp=>lamp.evaluate(el=>{
    const style=getComputedStyle(el,'::after');
    return {fill:style.backgroundColor,rim:style.borderTopColor};
  });
  await expect(center).toHaveAttribute('aria-pressed','false');
  await expect(corner).toHaveAttribute('aria-pressed','true');
  const off=await indicator(center),on=await indicator(corner);
  expect(off.fill).not.toBe(on.fill);
  expect(off.fill).not.toBe(off.rim);
  expect(on.fill).toBe(on.rim);
  await center.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Palco aceso em 1 jogada.');
  await expect(center).toBeFocused();
  expect(await indicator(center)).toEqual(on);
});
