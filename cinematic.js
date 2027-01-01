(()=>{"use strict";
const $=id=>document.getElementById(id),d=document.documentElement.dataset,
color="gt-accent",a=$(color),key="gt-motion-pref",m=$(key),b=$("anima"),auto=$("gt-auto"),
read=k=>{try{return localStorage.getItem(k)}catch{}},
save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
function tint(){
  a.value=read(color);
  d.accent=a.value=a.value||"blue";
}
tint();
a.onchange=()=>save(color,d.accent=a.value);
const mode=read(key),reduce=matchMedia("(prefers-reduced-motion: reduce)"),net=navigator.connection;
d.gtMotion=["sempre","off"].includes(mode)?mode:"on";
function sync(){
  auto.setAttribute("aria-pressed",String(d.gtMotion==="on"));
  m.checked=d.gtMotion==="sempre"||d.gtMotion!=="off"&&!reduce.matches&&!net?.saveData;
  b.textContent=b.title=m.checked?"Parar animação":"Ligar animação";
}
function choose(on){
  save(key,d.gtMotion=on?"sempre":"off");
  sync();
}
addEventListener("storage",e=>{
  try{if(e.storageArea!==localStorage)return}catch{return}
  if(e.key===null||e.key===color)tint();
  if(e.key===key&&e.newValue==="off"&&read(key)==="off"){d.gtMotion="off";sync()}
});
reduce.addEventListener("change",sync);
net?.addEventListener?.("change",sync);
sync();
auto.onclick=()=>{
  try{localStorage.removeItem(key)}catch{}
  d.gtMotion="on";
  sync();
};
m.onchange=()=>choose(m.checked);
b.onclick=()=>choose(!m.checked);
b.disabled=$("gt-customize").disabled=false;
$("gt-customize").onclick=()=>{sync();$("gt-prefs").showModal()};
})();
