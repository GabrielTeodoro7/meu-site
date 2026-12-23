(()=>{"use strict";
const pref=document.getElementById("gt-prefs"),accent=document.getElementById("gt-accent"),motion=document.getElementById("gt-motion-pref");
const read=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
accent.value=read("gt-accent","blue");if(!["blue","cyan","violet","amber"].includes(accent.value))accent.value="blue";
motion.checked=read("gt-motion-pref","on")!=="off";
function prefs(){document.documentElement.dataset.accent=accent.value;const mode=!motion.checked?"off":read("gt-motion-pref")==="sempre"?"sempre":"on";document.documentElement.dataset.gtMotion=mode;save("gt-accent",accent.value);save("gt-motion-pref",mode);const toggle=document.getElementById("motion-toggle");if(toggle&&toggle.getAttribute("aria-pressed")===String(motion.checked))toggle.click();}
[accent,motion].forEach(e=>e.addEventListener("change",prefs));document.getElementById("gt-customize").onclick=()=>pref.showModal();
// Quem liga a animação no topo é atendido mesmo que o aparelho peça menos movimento ou menos dados.
document.getElementById("anima").onclick=()=>{motion.checked=!document.documentElement.hasAttribute("data-serra");save("gt-motion-pref",motion.checked?"sempre":"off");prefs();};
prefs();
})();
