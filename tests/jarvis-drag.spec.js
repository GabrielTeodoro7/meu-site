const {test,expect}=require('@playwright/test');
const name='Conversar com J.A.R.V.I.S.';

test('face-only launcher drags without opening; deliberate mouse click still opens',async({page})=>{
  await page.setViewportSize({width:900,height:650});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const face=page.getByRole('button',{name});
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  await expect(face).toHaveText('');
  const old=await face.boundingBox();
  await expect(face.locator('svg')).toHaveCSS('animation-name','gt-glance');
  await page.mouse.move(old.x+old.width/2,old.y+old.height/2);
  const trace=face.locator('.gt-trace');
  await expect(trace).toHaveCSS('animation-name','gt-trace');
  await expect(face.locator('svg')).toHaveCSS('animation-duration','2.4s');
  await page.mouse.down();
  await page.mouse.move(112,160,{steps:4});
  await expect(face).toHaveAttribute('data-drag','');
  await expect(face.locator('svg')).toHaveCSS('animation-name','none');
  await expect(trace).toHaveCSS('opacity','0');
  await page.mouse.up();
  const next=await face.boundingBox();
  expect(next.x).toBeLessThan(old.x-300);
  expect(next.y).toBeLessThan(old.y-200);
  await expect(dialog).not.toBeVisible();
  await face.click();
  await expect(dialog).toBeVisible();
});

test('touch moves the launcher, rotation clamps it and reduced motion stays still',async({browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  try{
    const page=await context.newPage();
    const protocol=await context.newCDPSession(page);
    await page.goto('/');
    const face=page.getByRole('button',{name});
    const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
    await expect(face.locator('svg')).toHaveCSS('animation-name','none');
    await expect(face.locator('.gt-trace')).toHaveCSS('opacity','0');
    const r=await face.boundingBox();
    await protocol.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+28,y:r.y+28}]});
    await protocol.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:340,y:485}]});
    await protocol.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await expect(dialog).not.toBeVisible();
    expect((await face.boundingBox()).y).toBeLessThan(r.y-150);
    await page.setViewportSize({width:720,height:320});
    await expect.poll(async()=>{const p=await face.boundingBox();return p.y+p.height;}).toBeLessThanOrEqual(320);
    await face.tap();
    await expect(dialog).toBeVisible();
  }finally{await context.close()}
});

test('arrows move the face, Home resets and keyboard activation remains intact',async({page})=>{
  await page.setViewportSize({width:360,height:780});
  await page.goto('/');
  const face=page.getByRole('button',{name});
  await face.focus();
  const p=await face.boundingBox();
  await face.press('ArrowLeft');
  expect((await face.boundingBox()).x).toBeLessThan(p.x);
  await face.press('Home');
  await expect.poll(async()=>(await face.boundingBox()).x).toBe(p.x);
  await face.press('Enter');
  await expect(page.getByRole('dialog',{name:'J.A.R.V.I.S.'})).toBeVisible();
});

test('the launcher restores its place only in this tab, and Home forgets it',async({page,context})=>{
  await page.setViewportSize({width:390,height:780});
  await page.goto('/');
  const face=page.getByRole('button',{name});
  await expect(face).toBeVisible();
  const dock=await face.boundingBox();
  await page.mouse.move(dock.x+dock.width/2,dock.y+dock.height/2);
  await page.mouse.down();
  await page.mouse.move(110,240,{steps:4});
  await page.mouse.up();
  const chosen=await face.boundingBox();
  expect(chosen.x).toBeLessThan(dock.x);
  await expect(page.getByRole('dialog',{name:'J.A.R.V.I.S.'})).not.toBeVisible();
  await page.reload();
  await expect.poll(()=>face.boundingBox()).toEqual(chosen);
  const fresh=await context.newPage();
  await fresh.setViewportSize({width:390,height:780});
  await fresh.goto('/');
  await expect.poll(()=>fresh.getByRole('button',{name}).boundingBox()).toEqual(dock);
  await fresh.close();
  await face.press('ArrowDown');
  const moved=await face.boundingBox();
  expect(moved.y).toBeGreaterThan(chosen.y);
  await page.reload();
  await expect.poll(()=>face.boundingBox()).toEqual(moved);
  await face.press('Home');
  await page.reload();
  await expect.poll(()=>face.boundingBox()).toEqual(dock);
});

test('unavailable session storage does not break the launcher',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw new DOMException('Blocked','SecurityError');}}));
  await page.goto('/');
  const face=page.getByRole('button',{name});
  await expect(face).toBeVisible();
  const initial=await face.boundingBox();
  await face.press('ArrowLeft');
  expect((await face.boundingBox()).x).toBeLessThan(initial.x);
  await face.press('Enter');
  await expect(page.getByRole('dialog',{name:'J.A.R.V.I.S.'})).toBeVisible();
});

test('a temporarily narrow window does not forget the chosen launcher position',async({page})=>{
  await page.setViewportSize({width:840,height:720});
  await page.goto('/');
  const face=page.getByRole('button',{name});
  await face.press('ArrowUp');
  const chosen=await face.boundingBox();
  await page.setViewportSize({width:320,height:350});
  await expect.poll(async()=>{
    const {x,y,width,height}=await face.boundingBox();
    return x>=0 && y>=0 && x+width<=320 && y+height<=350;
  }).toBe(true);
  await page.setViewportSize({width:840,height:720});
  await expect.poll(()=>face.boundingBox()).toEqual(chosen);
  await page.setViewportSize({width:320,height:350});
  await page.reload();
  await expect(face).toBeVisible();
  await page.setViewportSize({width:840,height:720});
  await expect.poll(()=>face.boundingBox()).toEqual(chosen);
});
