(()=>{"use strict";
const $=id=>document.getElementById(id),d=document.documentElement.dataset,
a=$("gt-accent"),m=$("gt-motion-pref"),b=$("anima"),key="gt-motion-pref",
read=k=>{try{return localStorage.getItem(k)}catch{}},
save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
a.value=read("gt-accent");
d.accent=a.value||"blue";
a.value=d.accent;
a.onchange=()=>save("gt-accent",d.accent=a.value);
const mode=read(key),reduce=matchMedia("(prefers-reduced-motion: reduce)"),net=navigator.connection;
d.gtMotion=["sempre","off"].includes(mode)?mode:"on";
function sync(){
  m.checked=d.gtMotion==="sempre"||d.gtMotion!=="off"&&!reduce.matches&&!net?.saveData;
  b.textContent=b.title=m.checked?"Parar animação":"Ligar animação";
}
function choose(on){
  save(key,d.gtMotion=on?"sempre":"off");
  sync();
}
addEventListener("storage",e=>{
  if(e.key===key&&e.newValue==="off"&&e.storageArea===localStorage&&read(key)==="off"){d.gtMotion="off";sync()}
});
reduce.addEventListener("change",sync);
net?.addEventListener?.("change",sync);
sync();
m.onchange=()=>choose(m.checked);
b.onclick=()=>choose(!m.checked);
$("gt-customize").onclick=()=>{sync();$("gt-prefs").showModal()};
})();
