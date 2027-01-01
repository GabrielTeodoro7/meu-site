const {test,expect}=require('@playwright/test');

async function installShareMock(page, mode) {
  await page.addInitScript(mode=>{
    localStorage.setItem("gt-motion-pref","off");
    const calls=window.shareCalls={clipboard:[],native:[]};
    Object.defineProperty(navigator,'share',{value:mode==='copy'?undefined:async data=>{
      calls.native.push(data);
      throw new DOMException('',mode==='cancel'?'AbortError':'NotAllowedError');
    }});
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>{
      calls.clipboard.push(url);
      if(mode==='denied') throw new DOMException('','NotAllowedError');
    }}});
  },mode);
}

test('community share confirms the clean site link beside the focused button on a small screen',async({page,baseURL})=>{
  await page.setViewportSize({width:320,height:640});
  await installShareMock(page,'copy');
  await page.goto('/?rev=test#parcerias');
  const community=page.locator('.creator-community');
  const button=community.getByRole('button',{name:'Compartilhar o Universo GT',exact:false});
  await button.scrollIntoViewIfNeeded();
  await button.focus();
  await button.press('Enter');
  const status=community.getByRole('status');
  await expect(status).toHaveText('Link do site copiado.');
  await expect(status).toBeInViewport();
  await expect(button).toBeFocused();
  await expect(page.locator('#gt-intro-status')).toHaveCount(0);
  expect(await page.evaluate(()=>window.shareCalls.clipboard)).toEqual([new URL('/',baseURL).href]);
});

test('closing native share does not touch the clipboard',async({page})=>{
  await installShareMock(page,'cancel');
  await page.goto('/');
  await page.locator('#creator-share').press('Enter');
  expect(await page.evaluate(()=>window.shareCalls.native.length)).toBe(1);
  expect(await page.evaluate(()=>window.shareCalls.clipboard)).toEqual([]);
  await expect(page.locator('#creator-share-status')).toBeEmpty();
});

for(const [id,width] of [['creator-share',320],['community-share',390],['creator-share',1280]]){
  test('compartilhamento bloqueado oferece endereço limpo e selecionável em '+width,async({page,baseURL})=>{
    await page.setViewportSize({width,height:720});
    await installShareMock(page,'denied');
    await page.goto('/?origem=teste#redes');
    const trigger=page.locator('#'+id),status=page.locator('#'+id+'-status');
    await trigger.press('Enter');
    await expect(status).toContainText('Não deu para compartilhar.',{timeout:1500});
    const address=status.getByRole('textbox',{name:/Copie o link/});
    await expect(address).toBeVisible({timeout:1000});
    await expect(address).toHaveValue(new URL('/',baseURL).href);
    await expect(address).toHaveAttribute('readonly','');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(address).toBeFocused();
    expect(await address.evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd))).toBe(new URL('/',baseURL).href);
    expect(await page.evaluate(()=>window.shareCalls.clipboard.length)).toBe(1);
    await expect(page.locator('#gt-intro-status')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{}});
    await trigger.press('Enter');
    await expect(status).toHaveText('Link do site copiado.');
    await expect(address).toHaveCount(0);
  });
}

test('the share confirmation remains visible with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await installShareMock(page, 'copy');
  await page.goto('/');
  await page.locator('#creator-share').press('Enter');
  const status = page.locator('#creator-share-status');
  await expect(status).toHaveText('Link do site copiado.');
  await expect(status).toHaveCSS('border-left-width', '3px');
  await expect(status).toHaveCSS('animation-name', 'none');
});

test('um toque duplo não copia o link se o compartilhamento é cancelado',async({browser})=>{
  const context=await browser.newContext({hasTouch:true,isMobile:true,reducedMotion:'reduce',viewport:{width:390,height:700}});
  try{
    const page=await context.newPage();
    await page.route('https://**/*',route=>route.abort());
    await page.addInitScript(()=>{
      localStorage.setItem("gt-motion-pref","off");
      const calls=window.shareRace={native:0,clipboard:0};
      Object.defineProperty(navigator,'share',{value:()=>{
        const n=++calls.native;
        if(n===1)return new Promise((resolve,reject)=>{
          window.cancelShare=()=>reject(new DOMException('','AbortError'));
        });
        if(!calls.closed)return Promise.reject(new DOMException('','InvalidStateError'));
        return Promise.resolve();
      }});
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{calls.clipboard++}}});
    });
    await page.goto('/');
    const share=page.locator('#creator-share');
    await share.tap();
    await expect.poll(()=>page.evaluate(()=>window.shareRace.native)).toBe(1);
    await share.tap();
    expect(await page.evaluate(()=>window.shareRace)).toEqual({native:1,clipboard:0});
    await page.evaluate(()=>{window.shareRace.closed=true;window.cancelShare()});
    await expect(page.locator('#creator-share-status')).toBeEmpty();
    await share.tap();
    expect(await page.evaluate(()=>window.shareRace)).toEqual({native:2,clipboard:0,closed:true});
  }finally{await context.close()}
});

for(const width of [320,390,1280]){
  test('cenário atrasado não tira o endereço selecionado da tela em '+width,async({page,baseURL})=>{
    await page.setViewportSize({width,height:720});
    await installShareMock(page,'denied');
    await page.clock.install();
    let release;
    const gate=new Promise(resolve=>{release=resolve});
    await page.route('**/serra/quarto.css*',async route=>{await gate;await route.continue()});
    await page.goto('/?origem=teste#redes',{waitUntil:'domcontentloaded'});
    const trigger=page.locator('#creator-share');
    await trigger.press('Enter');
    const address=page.locator('#creator-share-status input');
    await expect(address).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(address).toBeFocused();
    await expect(address).toBeInViewport({ratio:.98});
    release();
    await expect(page.locator('html')).toHaveClass(/quarto/);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await expect(address).toBeInViewport({ratio:.98,timeout:900});
    await expect(address).toBeFocused();
    expect(await address.evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd))).toBe(new URL('/',baseURL).href);
    await page.clock.fastForward(2600);
    // Outro bloco acima termina de ganhar altura depois da montagem.
    await page.evaluate(()=>{document.documentElement.style.overflowAnchor=document.body.style.overflowAnchor="none";document.querySelector(".creator-hero").style.paddingBottom="540px"});
    await expect(address).toBeInViewport({ratio:.98,timeout:900});
    await expect(address).toBeFocused();
    await page.clock.fastForward(3000);
    await page.evaluate(()=>{document.querySelector(".creator-hero").style.paddingBottom="1500px"});
    await expect(address).toBeInViewport({ratio:.98,timeout:900});
    await expect(address).toBeFocused();
    await page.evaluate(()=>{window.dispatchEvent(new WheelEvent("wheel",{deltaY:800}));window.scrollBy({top:800,behavior:"instant"})});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await expect(address).not.toBeInViewport();
  });
}

test('a seleção não recupera o foco quando o visitante segue com Tab',async({page})=>{
  await installShareMock(page,'denied');
  await page.goto('/#redes');
  await expect(page.locator('html')).toHaveClass(/quarto/);
  await page.locator('#creator-share').press('Enter');
  const address=page.locator('#creator-share-status input[readonly]');
  await expect(address).toBeVisible();
  await address.evaluate(el=>{const next=document.createElement("input");next.id="next-field";el.after(next)});
  await address.focus();
  await page.keyboard.press('Tab');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await expect(page.locator('#next-field')).toBeFocused();
});

test('salto tardio para o fragmento não quebra o Tab após compartilhar pelo teclado',async({page})=>{
  await installShareMock(page,'denied');
  await page.goto("/");
  await page.locator("#creator-share").scrollIntoViewIfNeeded();
  await expect(page.locator("html")).toHaveClass(/quarto/);
  await page.evaluate(()=>history.replaceState(null,"","#redes"));
  const trigger=page.locator('#creator-share');
  await trigger.press('Enter');
  const address=page.locator('#creator-share-status input');
  await expect(address).toBeVisible();
  // Simula a perda sem outro alvo observada no WebKit durante a navegação nativa.
  await trigger.evaluate(button=>button.blur());
  await expect(trigger).toBeFocused({timeout:1200});
  await page.keyboard.press('Tab');
  await expect(address).toBeFocused();
});

for(const width of [320,390,1280])test('salto de fragmento durante a espera da cópia mantém o Tab em '+width,async({page})=>{
  await page.setViewportSize({width,height:720});
  await installShareMock(page,'denied');
  await page.goto('/');
  const trigger=page.locator('#creator-share');
  await trigger.scrollIntoViewIfNeeded();
  await expect(page.locator('html')).toHaveClass(/quarto/);
  await page.evaluate(()=>{
    history.replaceState(null,'','#redes');
    navigator.clipboard.writeText=()=>new Promise((_,reject)=>{
      window.denyCopy=()=>reject(new DOMException('','NotAllowedError'));
    });
  });
  await trigger.press('Enter');
  await page.waitForFunction(()=>typeof window.denyCopy==='function');
  await trigger.evaluate(el=>el.blur());
  await page.evaluate(()=>window.denyCopy());
  const field=page.locator('#creator-share-status input');
  await expect(field).toBeVisible();
  await expect(trigger).toBeFocused({timeout:1200});
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await expect(field).toBeInViewport({ratio:.98});
});

for(const width of [320,390,1280])test('mudança de altura sem IntersectionObserver mantém o link visível em '+width,async({page})=>{
  await page.setViewportSize({width,height:720});
  await installShareMock(page,'denied');
  await page.goto('/');
  await page.locator('#creator-share').scrollIntoViewIfNeeded();
  await expect(page.locator('html')).toHaveClass(/quarto/);
  await page.evaluate(()=>{
    delete window.IntersectionObserver;
    document.documentElement.style.overflowAnchor=document.body.style.overflowAnchor='none';
  });
  const trigger=page.locator('#creator-share');
  await trigger.scrollIntoViewIfNeeded();
  await trigger.press('Enter');
  const address=page.locator('#creator-share-status input');
  await expect(address).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(address).toBeFocused();
  await address.evaluate(el=>{
    el.scrollIntoView({block:'center',behavior:'instant'});
    document.querySelector('.creator-hero').style.paddingBottom='900px';
  });
  await expect(address).toBeInViewport({ratio:.98,timeout:1200});
  await expect(address).toBeFocused();
  await page.evaluate(()=>{
    window.dispatchEvent(new WheelEvent('wheel',{deltaY:900}));
    window.scrollBy({top:900,behavior:'instant'});
    document.querySelector('.creator-hero').style.paddingBottom='960px';
  });
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  await expect(address).not.toBeInViewport();
});

for(const [id,width] of [['creator-share',320],['community-share',390],['creator-share',1280]]){
  test('perda de foco antes do Enter não impede compartilhar em '+width,async({page})=>{
    await page.setViewportSize({width,height:720});
    await installShareMock(page,'denied');
    await page.goto('/#redes');
    await expect(page.locator('html')).toHaveClass(/quarto/);
    const trigger=page.locator('#'+id);
    await page.keyboard.press('Tab');
    // Perda de foco sem destino entre a navegação de teclado e a ativação.
    await trigger.evaluate(el=>{el.focus();el.blur()});
    await expect(trigger).toBeFocused({timeout:1200});
    expect(await page.evaluate(()=>window.shareCalls.native.length)).toBe(0);
    await page.keyboard.press('Enter');
    const address=page.locator('#'+id+'-status input');
    await expect(address).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(address).toBeFocused();
    expect(await page.evaluate(()=>window.shareCalls.native.length)).toBe(1);
  });
}

for(const width of [320,390,1280])test('cópia tardia respeita a rolagem do visitante em '+width,async({page})=>{
  await page.setViewportSize({width,height:640});
  await installShareMock(page,'copy');
  await page.goto('/',{waitUntil:'networkidle'});
  await page.addStyleTag({content:'html,body{scroll-behavior:auto!important}'});
  await page.evaluate(()=>{
    navigator.clipboard.writeText=()=>new Promise(resolve=>{window.finishCopy=resolve});
  });
  const share=page.locator('#community-share');
  await share.scrollIntoViewIfNeeded();
  await share.press('Enter');
  await page.waitForFunction(()=>!!window.finishCopy);
  await page.mouse.move(100,320);
  // Conteúdo carregado durante a subida pode deslocar a página antes da cópia.
  // Repita o gesto só na preparação; depois de liberar a cópia não role mais.
  await expect.poll(async()=>{
    await page.mouse.wheel(0,-30000);
    return page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(window.scrollY)))));
  }).toBeLessThanOrEqual(2);
  await expect(share).not.toBeInViewport();
  await expect(share).toBeFocused();
  await page.evaluate(()=>window.finishCopy());
  await expect(page.locator('#community-share-status')).toHaveText('Link do site copiado.');
  expect(await page.evaluate(()=>window.scrollY)).toBeLessThanOrEqual(2);
});

test('dois saltos sem destino preservam botão e link até a próxima ação',async({page,baseURL})=>{
  await installShareMock(page,'denied');
  await page.goto('/');
  const trigger=page.locator('#creator-share'),address=page.locator('#creator-share-status input');
  await trigger.scrollIntoViewIfNeeded();
  await expect(page.locator('html')).toHaveClass(/quarto/);
  await page.evaluate(()=>history.replaceState(null,'','#redes'));
  await trigger.press('Enter');
  await expect(address).toBeVisible();
  for(const control of [trigger,address]){
    if(control===address)await page.keyboard.press('Tab');
    await expect(control).toBeFocused();
    for(let i=0;i<2;i++){
      await control.evaluate(el=>el.blur());
      await expect(control).toBeFocused({timeout:700});
    }
  }
  expect(await address.evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd))).toBe(new URL('/',baseURL).href);
  await page.keyboard.press('Shift+Tab');
  await expect(trigger).toBeFocused();
  await expect(address).not.toBeFocused();
});

test('o botão volta antes da próxima tecla mesmo com temporizadores ocupados',async({page})=>{
  await installShareMock(page,'denied');
  await page.goto('/');
  const button=page.locator('#creator-share');
  await button.scrollIntoViewIfNeeded();
  await expect(page.locator('html')).toHaveClass(/quarto/);
  await page.keyboard.press('Tab');
  const ready=await button.evaluate(async el=>{
    history.replaceState(null,'','#redes');
    el.focus();
    el.blur();
    await Promise.resolve();
    return document.activeElement===el;
  });
  expect(ready).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.locator('#creator-share-status input')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator('#creator-share-status input')).toBeFocused();
});
