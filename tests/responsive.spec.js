const {test,expect}=require('@playwright/test');
const sizes=[{width:320,height:640},{width:360,height:800},{width:390,height:844},{width:412,height:915},{width:768,height:1024},{width:1024,height:768},{width:1280,height:720},{width:1920,height:1080},{width:844,height:390}];
async function assertLayout(page){
 const errors=await page.evaluate(()=>{
 const w=document.documentElement.clientWidth,issues=[];
 if(document.documentElement.scrollWidth>w+2)issues.push('Horizontal page overflow: '+document.documentElement.scrollWidth+' > '+w);
 for(const el of document.querySelectorAll('h1,h2,h3,.motion-word,.brand-text,.project-art strong,.tab,.btn,input,textarea')){
 if(!el.getClientRects().length||el.closest('[hidden]'))continue;
 const r=el.getBoundingClientRect();if(r.width===0||r.height===0)continue;
 const name=el.id?'#'+el.id:el.textContent.trim().slice(0,80)||el.tagName.toLowerCase();
 if(r.left< -2||r.right>w+2)issues.push('Outside viewport: '+name);
 if(el.clientWidth>0&&el.scrollWidth>el.clientWidth+3)issues.push(`Content overflow: ${name} (${el.scrollWidth} > ${el.clientWidth})`);
 }
 return issues;
 });expect(errors).toEqual([]);
}
for(const size of sizes){
 test('layout '+size.width+'x'+size.height,async({page})=>{
 await page.setViewportSize(size);
 const runtime=[];page.on('pageerror',e=>runtime.push(e.message));
 await page.route('https://api.github.com/**',async route=>{const path=new URL(route.request().url()).pathname;const data=path.endsWith('/repos')?[{name:'Projeto-de-teste-com-nome-longo',description:'Descrição de teste de responsividade',language:'JavaScript',updated_at:'2026-01-01',html_url:'https://github.com/GabrielTeodoro7/meu-site',stargazers_count:0}]:{public_repos:1,followers:0,following:0};await route.fulfill({json:data});});
 await page.goto('/');await page.waitForTimeout(950);await assertLayout(page);
 await expect(page.locator('.creator-hero')).toBeVisible();await expect(page.locator('#aovivo')).toBeVisible();await page.locator('[data-filter=fe]').click();await expect(page.locator('[data-filter=fe]')).toHaveAttribute('aria-pressed','true');await assertLayout(page);
 await page.goto('/pro.html');await page.waitForTimeout(400);await assertLayout(page);
 for(const section of ['sobre','projetos','resenha','conquistas']){
 const menu=page.locator('#menu-toggle');if(await menu.isVisible()&&await menu.getAttribute('aria-expanded')!=='true')await menu.click();
 await page.locator('[data-tab="'+section+'"]').click();await expect(page.locator('#panel-'+section)).toBeVisible();await page.waitForTimeout(400);await assertLayout(page);
 }
 // Ao Vivo now lives in Creator; cover the old direct bookmark's layout too.
 await page.goto('/pro.html#aovivo');
 await expect(page.locator('#panel-aovivo')).toBeVisible();
 await expect(page.locator('#panel-aovivo a')).toHaveAttribute('href','index.html#aovivo');
 await assertLayout(page);
 for(const theme of ['light','dark']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await assertLayout(page);}
 await page.goto('/admin.html');
 await expect(page.locator('#cfg-save')).toBeEnabled();
 await assertLayout(page);
 await page.locator('#title').fill('Teste de publicação');await page.locator('#text').fill('Texto de exemplo.');await expect(page.locator('#preview-title')).toHaveText('Teste de publicação');
 expect(runtime).toEqual([]);
 });
}
