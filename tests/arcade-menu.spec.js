const {test,expect}=require('@playwright/test');

for(const width of [320,1280]){
  test.describe('Arcade menu at '+width+'px',()=>{
    test.use({viewport:{width,height:800},javaScriptEnabled:false});
    test('all three games are discoverable without JavaScript and accept keyboard navigation',async({page})=>{
      await page.goto('/#gt-arcade');
      await expect(page.getByRole('heading',{name:'Arcade do Universo GT',exact:true})).toBeInViewport();
      const menu=page.getByRole('navigation',{name:'Jogos do Arcade',exact:true});
      const links=menu.getByRole('link');
      await expect(links).toHaveCount(3);
      const boxes=await links.evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
      expect(boxes.every(r=>r.left>=0&&r.right<=width&&r.height>=44)).toBe(true);
      await menu.getByRole('link',{name:/Reflexo/}).press('Enter');
      await expect(page).toHaveURL(/#gt-reflex-title$/);
      await expect(page.getByRole('heading',{name:'Teste seu reflexo.',exact:true})).toBeFocused();
      await menu.getByRole('link',{name:/Memória de Sinais/}).press('Enter');
      await expect(page).toHaveURL(/#gt-memory$/);
      await expect(page.locator('#gt-memory')).toBeFocused();
      await menu.getByRole('link',{name:/Jogar Acende o Palco/}).press('Enter');
      await expect(page.getByRole('heading',{name:'Acende o Palco',exact:true})).toBeVisible();
    });
  });
}
