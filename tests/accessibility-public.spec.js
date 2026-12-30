const {test,expect}=require('@playwright/test');
const {source}=require('axe-core');
const {execFileSync}=require('node:child_process');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');

let artifact;
test.beforeAll(()=>{
  artifact=mkdtempSync(join(tmpdir(),'gt-axe-'));
  execFileSync('bash',['.github/scripts/build_public_site.sh',artifact]);
});
test.afterAll(()=>{if(artifact)rmSync(artifact,{recursive:true,force:true})});

for(const colorScheme of ['light','dark']){
  for(const width of [390,1440]){
    for(const path of ['index.html','pro.html','admin.html']){
      test(`Acessibilidade pública: ${path} ${colorScheme} ${width}px`,async({page})=>{
        await page.setViewportSize({width,height:844});
        await page.emulateMedia({colorScheme,reducedMotion:'reduce'});
        await page.route('https://**/*',route=>route.abort());
        // Use the actual public Studio HTML, not development-only controls.
        await page.route('**/'+path,route=>route.fulfill({
          path:join(artifact,path),contentType:'text/html; charset=utf-8'
        }));
        await page.goto('/'+path);
        await expect(page.locator('html')).toHaveAttribute('data-theme',colorScheme);
        if(path==='index.html')await expect(page.locator('#live-status')).not.toHaveText('Consultando agenda…');
        if(path==='admin.html'){
          await expect(page.locator('#studio-posts')).not.toHaveText('Carregando…');
          await page.getByText('Preparar vídeo para o catálogo',{exact:true}).click();
        }
        // Inject only through the local test browser, without changing the site's CSP.
        await page.evaluate(source);
        const result=await page.evaluate(()=>axe.run({
          runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}
        }));
        expect(result.passes.length).toBeGreaterThan(0);
        expect(result.violations.map(rule=>({
          id:rule.id,impact:rule.impact,targets:rule.nodes.map(node=>node.target)
        }))).toEqual([]);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        // Incomplete results (e.g. contrast over images) need manual review, not a false pass.
        if(result.incomplete.length)test.info().annotations.push({
          type:'revisão manual',description:result.incomplete.map(rule=>rule.id).join(', ')
        });
      });
    }
  }
}
