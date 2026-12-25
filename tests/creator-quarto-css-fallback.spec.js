const {test,expect}=require('@playwright/test');

for (const reducedMotion of ['reduce','no-preference']) {
  test('Creator is usable when the room stylesheet fails: '+reducedMotion,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion});
    await page.route('https://player.kick.com/**',route=>route.abort());
    await page.route('**/assets/serra/quarto.css?*',route=>route.abort('failed'));
    const stylesheet=page.waitForEvent('requestfailed',{predicate:r=>r.url().includes('/assets/serra/quarto.css?')});
    await page.goto('/');
    if(reducedMotion==='reduce')await page.locator('h1').press('Shift');
    await stylesheet;
    // Without its styling, the room must not replace the navigation or the activity grid.
    await expect(page.locator('.studio-view')).toHaveCount(0);
    await expect(page.locator('.quarto-tela,.fixa,.cena')).toHaveCount(0);
    await expect(page.locator('#lifestyle > .lifestyle-grid #muay-thai h3')).toHaveText(/Muay Thai/);
    await page.locator('.pontos a[href="#muay-thai"]').press('Enter');
    await expect(page).toHaveURL(/#muay-thai$/);
    await expect(page.locator('#muay-thai')).toBeInViewport();
  });
}
