(()=>{"use strict";
const root=document.documentElement,$=id=>document.getElementById(id);
const pref=$("gt-prefs"),accent=$("gt-accent"),motion=$("gt-motion-pref");
const read=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
accent.value=read("gt-accent","blue");
if(!accent.value)accent.value="blue";
root.dataset.accent=accent.value;
accent.onchange=()=>save("gt-accent",root.dataset.accent=accent.value);

const mode=read("gt-motion-pref","on");
root.dataset.gtMotion=mode==="sempre"||mode==="off"?mode:"on";
// As preferências podem ficar prontas antes da cena e do catálogo.
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const active=()=>root.dataset.gtMotion==="sempre"||root.dataset.gtMotion!=="off"&&!reduce.matches&&!navigator.connection?.saveData;
const sync=()=>{
  motion.checked=active();
  $("anima").textContent=$("anima").title=motion.checked?"Parar animação":"Ligar animação";
};
reduce.addEventListener("change",sync);
navigator.connection?.addEventListener?.("change",sync);
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:["data-gt-motion"]});
sync();
function choose(on){
  // A escolha explícita também permite ligar quando o aparelho pede menos movimento.
  root.dataset.gtMotion=on?"sempre":"off";
  save("gt-motion-pref",root.dataset.gtMotion);
}
motion.onchange=()=>choose(motion.checked);
$("anima").onclick=()=>choose(!active());
$("gt-customize").onclick=()=>{sync();pref.showModal()};
})();
