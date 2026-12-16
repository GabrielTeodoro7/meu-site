(()=>{"use strict";
const pref=document.getElementById("gt-prefs"),accent=document.getElementById("gt-accent"),motion=document.getElementById("gt-motion-pref"),autoplay=document.getElementById("gt-auto-intro"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
const read=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
accent.value=read("gt-accent","blue");if(!["blue","cyan","violet","amber"].includes(accent.value))accent.value="blue";
motion.checked=read("gt-motion-pref","on")!=="off";autoplay.checked=read("gt-auto-intro","off")!=="off";
function prefs(){document.documentElement.dataset.accent=accent.value;document.documentElement.dataset.gtMotion=motion.checked?"on":"off";save("gt-accent",accent.value);save("gt-motion-pref",motion.checked?"on":"off");save("gt-auto-intro",autoplay.checked?"on":"off");const toggle=document.getElementById("motion-toggle");if(toggle&&toggle.getAttribute("aria-pressed")===String(motion.checked))toggle.click();}
[accent,motion,autoplay].forEach(e=>e.addEventListener("change",prefs));document.getElementById("gt-customize").onclick=()=>pref.showModal();prefs();
const replay=document.getElementById("gt-replay"),status=document.getElementById("gt-intro-status");
const loadingMessage="Carregando abertura…";
let loading=false,retries=0;
async function play(auto=false){
 if(loading||reduced.matches||!motion.checked||(auto&&location.hash))return;
 loading=true;
 const startFocus=document.activeElement,startURL=location.href;
 const stillHere=()=>!document.hidden&&document.activeElement===startFocus&&location.href===startURL;
 status.textContent=auto?"":loadingMessage;
 try{
   let deadline;
   const module=await Promise.race([
     import("./cinematic-intro.js?v=14"+(retries?"&retry="+retries:"")),
     new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error("Script da abertura")),8000);})
   ]).finally(()=>clearTimeout(deadline));
   if(!stillHere()||reduced.matches||!motion.checked)return;
   const playIntro=await module.prepareIntro();
   if(stillHere()&&!reduced.matches&&motion.checked)playIntro();
 }catch{retries++;if(stillHere())status.textContent="A abertura não carregou. Tente de novo."}
 finally{loading=false;if(status.textContent===loadingMessage)status.textContent="";}
}
const watch=document.getElementById("gt-watch");
function launch(e){
 e.currentTarget.after(status);
 if(reduced.matches||!motion.checked){status.textContent="A animação está desativada pelas preferências de movimento.";return}
 play();
}
replay.onclick=launch;
if(watch){watch.hidden=false;watch.onclick=launch}
let seen=false;try{seen=sessionStorage.getItem("gt-intro-seen")==="1"}catch{}
if(document.body.dataset.experience==="creator"&&!seen&&autoplay.checked&&motion.checked&&!reduced.matches&&!location.hash)requestAnimationFrame(()=>play(true));
})();
