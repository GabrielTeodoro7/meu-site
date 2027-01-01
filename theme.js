(()=>{
"use strict";
const key="gt-theme",modes=["system","light","dark"],labels=["sistema","claro","escuro"],root=document.documentElement.dataset,media=matchMedia("(prefers-color-scheme: dark)");
let mode=0,btn;
function apply(){
 root.theme=mode?modes[mode]:media.matches?"dark":"light";
 if(btn){
  btn.textContent="Tema: "+labels[mode];
  btn.setAttribute("aria-label",btn.textContent+". Clique para alternar.");
 }
}
function read(){
 try{mode=Math.max(0,modes.indexOf(localStorage.getItem(key)))}catch{}
 apply();
}
try{if(localStorage.getItem("gt-motion-pref")==="off")root.gtMotion="off"}catch{}
read();
addEventListener("storage",e=>{
 if(e.key!==null&&e.key!==key)return;
 try{if(e.storageArea===localStorage)read()}catch{}
});
document.addEventListener("readystatechange",()=>{
 btn=document.getElementById("theme-toggle");
 apply();
 if(!btn)return;
 btn.disabled=false;
 btn.addEventListener("click",()=>{
  mode=(mode+1)%modes.length;
  try{localStorage.setItem(key,modes[mode])}catch{}
  apply();
 });
},{once:true});
media.addEventListener?.("change",apply);
})();
