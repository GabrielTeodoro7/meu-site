const {defineConfig}=require('@playwright/test');

module.exports=defineConfig({
  testDir:'./tests',
  // Só fluxos com asserções independentes do motor; a suíte Chromium inteira continua obrigatória.
  testMatch:['**/creator-search-focus.spec.js','**/creator-hotspot-anchor.spec.js','**/creator-nav-touch.spec.js','**/creator-share.spec.js','**/creator-favorites-storage.spec.js','**/creator-quarto-css-fallback.spec.js',
    '**/creator-controls-first-tap.spec.js','**/creator-motion-preference-sync.spec.js','**/creator-signal-colors.spec.js','**/creator-social-fallback.spec.js','**/creator-catalog-fallback.spec.js','**/creator-video-official-fallback.spec.js','**/live-channel-first-paint.spec.js','**/kick-player.spec.js','**/live-agenda-cross-browser.spec.js',
    '**/pro-motion-preference-sync.spec.js','**/pro-first-paint.spec.js','**/pro-photo-css-resilience.spec.js','**/pro-photo-second-response.spec.js','**/pro-photo-first-gesture.spec.js','**/pro-csp.spec.js','**/public-network-boundaries.spec.js','**/pro-basic-navigation.spec.js','**/pro-menu-resize.spec.js','**/jarvis-launch-feedback.spec.js','**/jarvis-game-brand.spec.js','**/studio-edit-export.spec.js','**/studio-public-artifact.spec.js'],
  // Distribua por teste entre as etapas, sem executar casos simultâneos.
  fullyParallel:true,
  workers:1,
  retries:0,
  timeout:30000,
  globalTimeout:120000,
  use:{baseURL:'http://127.0.0.1:8081',browserName:'webkit',reducedMotion:'reduce'},
  webServer:{
    command:'python3 -m http.server 8081 --bind 127.0.0.1 --directory _site',
    url:'http://127.0.0.1:8081',
    reuseExistingServer:false,
  },
});
