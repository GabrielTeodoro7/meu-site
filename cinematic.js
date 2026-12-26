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
const active=()=>root.hasAttribute("data-serra");
const sync=()=>{motion.checked=active()};
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:["data-serra"]});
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
