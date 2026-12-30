const {test,expect}=require('@playwright/test');
const {source}=require('axe-core');
for(const colorScheme of ['light','dark'])test('As opções dos projetos do J.A.R.V.I.S. são acessíveis: '+colorScheme,async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({colorScheme,reducedMotion:'reduce'});
  await page.route('https://**/*',r=>r.abort());
  await page.goto('/');
  await page.locator('#gt-bot').press('Enter');
  const dialog=page.getByRole('dialog',{name:'J.A.R.V.I.S.'});
  const input=dialog.getByLabel('Sua pergunta');
  await input.fill('Me mostra os projetos');await input.press('Enter');
  await expect(dialog.getByRole('button',{name:'DEU BICHO!',exact:true})).toBeVisible();
  await page.evaluate(source);
  const result=await page.evaluate(()=>axe.run('#gt-chat',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
  expect(result.passes.length).toBeGreaterThan(0);
  expect(result.violations.map(r=>({id:r.id,targets:r.nodes.map(n=>n.target)}))).toEqual([]);
  if(result.incomplete.length)test.info().annotations.push({type:'revisão manual',description:result.incomplete.map(r=>r.id).join(', ')});
});
