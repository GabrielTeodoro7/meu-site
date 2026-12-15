// Only measure visible chapters. Keep the page usable without JS or motion.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const nodes = document.querySelectorAll('.studio-view,.creator-hero,.creator-section,.ridge,.hero,.panel,.contact-block,.gt-explore');
  const assetRoot=document.currentScript.src;
  const cabin=document.querySelector('.studio-view');
  if(cabin){
    const lazy=new IntersectionObserver(entries=>{
      if(!entries[0].isIntersecting) return;
      const image=new Image();
      image.alt='';
      image.src=new URL('cabin.webp',assetRoot).href;
      cabin.append(image);
      lazy.disconnect();
    },{rootMargin:'300px'});
    lazy.observe(cabin);
  }
  const visible = new Set();
  let frame = 0;
  function paint() {
    frame = 0;
    const height = innerHeight;
    const measurements = Array.from(visible, node => [node, node.getBoundingClientRect()]);
    for (const [node, rect] of measurements) {
      const travel = Math.min(1, Math.max(0, -rect.top / Math.max(rect.height, 1)));
      const entrance = Math.min(1,Math.max(0,(rect.top/height - .58)/.42));
      node.style.setProperty('--travel',travel.toFixed(3));
      node.style.setProperty('--enter',entrance.toFixed(3));
    }
  }
  function schedule() {
    if (!frame && visible.size) frame = requestAnimationFrame(paint);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    schedule();
  }, {rootMargin:'80px'});
  function sync() {
    observer.disconnect();
    visible.clear();
    const enabled = !reduce.matches && root.dataset.gtMotion !== 'off' && !navigator.connection?.saveData;
    root.toggleAttribute('data-serra', enabled);
    if (enabled) nodes.forEach(node => observer.observe(node));
  }
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-gt-motion']});
  reduce.addEventListener('change',sync);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  sync();
})();
