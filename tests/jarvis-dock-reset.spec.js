const {test,expect}=require('@playwright/test');

test('touch can return the displaced JARVIS to the corner without closing its chat',async({browser})=>{
  const ctx=await browser.newContext({viewport:{width:320,height:640},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  try{
    const page=await ctx.newPage();
    const protocol=await ctx.newCDPSession(page);
    await page.goto('/');
    const face=page.getByRole('button',{name:'Conversar com J.A.R.V.I.S.'});
    const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
    const close=dialog.getByRole('button',{name:'Fechar chat'});
    const reset=dialog.getByRole('button',{name:'Voltar rosto ao canto'});
    await face.tap();
    await expect(dialog).toBeVisible();
    await expect(reset).toBeHidden();
    await close.tap();
    const dock=await face.boundingBox();
    await protocol.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:dock.x+28,y:dock.y+28}]});
    await protocol.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:110,y:230}]});
    await protocol.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await expect.poll(async()=>(await face.boundingBox()).x).toBeLessThan(dock.x-80);
    await face.tap();
    const q=dialog.getByLabel('Sua pergunta');
    await q.fill('Tem live?');
    await q.press('Enter');
    await expect(dialog.getByRole('log')).toContainText('Tem live?');
    await reset.tap();
    await expect(reset).toBeHidden();
    await expect(dialog.locator('#gt-bot-dock-status')).toHaveText('Rosto de volta ao canto.');
    await expect(close).toBeFocused();
    await expect(dialog.getByRole('log')).toContainText('Tem live?');
    await close.tap();
    await expect.poll(()=>face.boundingBox()).toEqual(dock);
    await page.reload();
    await expect.poll(()=>face.boundingBox()).toEqual(dock);
  } finally {await ctx.close();}
});
