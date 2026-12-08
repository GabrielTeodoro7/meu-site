(function(){
"use strict";
var modes=["system","light","dark"], labels={system:"Tema: sistema",light:"Tema: claro",dark:"Tema: escuro"};
var mode="system", media=window.matchMedia("(prefers-color-scheme: dark)");
try { var saved=localStorage.getItem("gt-theme"); if(modes.includes(saved)) mode=saved; } catch(e){}
function apply(){
 document.documentElement.dataset.theme=mode==="system"?(media.matches?"dark":"light"):mode;
 var button=document.getElementById("theme-toggle");
 if(button){button.textContent=labels[mode];button.setAttribute("aria-label",labels[mode]+". Clique para alternar.");}
}
apply();
document.addEventListener("DOMContentLoaded",function(){
 apply();
 var button=document.getElementById("theme-toggle");
 if(button) button.addEventListener("click",function(){mode=modes[(modes.indexOf(mode)+1)%modes.length];try{localStorage.setItem("gt-theme",mode);}catch(e){}apply();});
});
if(media.addEventListener)media.addEventListener("change",apply);
})();