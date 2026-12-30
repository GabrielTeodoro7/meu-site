(()=>{"use strict";const $=id=>document.getElementById(id),form=$("creator-settings"),button=$("cfg-save"),status=$("cfg-status"),tokenField=$("cfg-token"),download=$("cfg-download");if(!form)return;const hosts={kick:["kick.com"],youtube:["youtube.com","youtu.be"],instagram:["instagram.com"],tiktok:["tiktok.com"],twitch:["twitch.tv"]};let loaded=null;function valid(value,key){if(!value)return "";if(/\s/.test(value))throw Error("Informe um link em uma linha, sem espaços: "+key);const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password||u.port||!hosts[key].some(h=>u.hostname===h||u.hostname.endsWith("."+h)))throw Error("Link inválido de "+key);return u.href;}
const brasilia = new Intl.DateTimeFormat("en-CA",{
  timeZone:"America/Sao_Paulo",calendar:"gregory",numberingSystem:"latn",
  year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"
});
function studioDate(value){
  if(typeof value!=="string"||!/(?:Z|[+-]\d{2}:\d{2})$/i.test(value))return "";
  const date=new Date(value);
  if(!Number.isFinite(+date))return "";
  const p=Object.fromEntries(brasilia.formatToParts(date).map(part=>[part.type,part.value]));
  return p.year.padStart(4,"0")+"-"+p.month+"-"+p.day+"T"+p.hour+":"+p.minute;
}
function fromStudioDate(value){
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error("Data inválida.");
  const wall=Date.parse(value+":00Z");
  if(!Number.isFinite(wall))throw Error("Data inválida.");
  // Compare zone offsets around the requested day, then round-trip each candidate.
  // This rejects a skipped or repeated wall-clock hour rather than guessing.
  const offsets=new Set([-86400000,0,86400000].map(delta=>{
    const probe=new Date(wall+delta);
    return Date.parse(studioDate(probe.toISOString())+":00Z")-Number(probe);
  }));
  const matches=Array.from(offsets,offset=>new Date(wall-offset)).filter(date=>
    Number.isFinite(+date)&&studioDate(date.toISOString())===value
  );
  if(matches.length!==1)throw Error("Horário inválido ou ambíguo em Brasília. Escolha outro horário.");
  return matches[0].toISOString();
}
function readForm(){
  const channels={};
  Object.keys(hosts).forEach(k=>channels[k]=valid($("cfg-"+k).value.trim(),k));
  const dateField=$("cfg-live-date"),date=dateField.value,saved=loaded?.nextLive?.date;
  const title=$("cfg-live-title").value.trim();
  if(title&&!date){
    dateField.focus();
    throw Error("Informe o horário em Brasília. Para remover a live da agenda, limpe também o título.");
  }
  const nextLive=date?{
    date:date===studioDate(saved)?new Date(saved).toISOString():fromStudioDate(date),
    title:title||"Próxima live"
  }:null;
  return {channels,nextLive};
}
function configFile(base,changes){return JSON.stringify({...base,...changes},null,2)+"\n";}
function sortedConfig(value){
  if(Array.isArray(value))return value.map(sortedConfig);
  if(value&&typeof value==="object")return Object.fromEntries(
    Object.keys(value).sort().map(key=>[key,sortedConfig(value[key])])
  );
  return value;
}
function settingsSnapshot(config){
  return JSON.stringify(sortedConfig([config.channels,config.nextLive]));
}
const retry=$("cfg-retry"),resolve=$("cfg-resolve");
let pendingConfig=null;
const configFields=[...Object.keys(hosts).map(k=>$("cfg-"+k)),$("cfg-live-title"),$("cfg-live-date")];
let lastConfigForm;
const configFormValues=()=>JSON.stringify(configFields.map(field=>field.value));
function warnOnConfigLeave(event){
  event.preventDefault();
  event.returnValue="";
}
function syncConfigLeaveGuard(){
  const changed=lastConfigForm!==undefined&&configFormValues()!==lastConfigForm;
  if(changed)addEventListener("beforeunload",warnOnConfigLeave);
  else removeEventListener("beforeunload",warnOnConfigLeave);
}
configFields.forEach(field=>{
  field.addEventListener("input",syncConfigLeaveGuard);
  field.addEventListener("change",syncConfigLeaveGuard);
});
let loading=false;
function isConfig(value){return value&&typeof value==="object"&&!Array.isArray(value)}
function fillConfig(config){
  Object.keys(hosts).forEach(k=>$("cfg-"+k).value=config.channels?.[k]||"");
  $("cfg-live-title").value=config.nextLive?.title||"";
  $("cfg-live-date").value=studioDate(config.nextLive?.date);
  loaded=config;
  lastConfigForm=configFormValues();
  syncConfigLeaveGuard();
}
resolve.addEventListener("click",()=>{
  if(!pendingConfig||!confirm("Trocar os campos dos canais e da agenda pela versão encontrada no GitHub? O rascunho de publicação continuará aberto."))return;
  fillConfig(pendingConfig);
  pendingConfig=null;
  resolve.hidden=true;
  if(button)button.disabled=false;
  configFields[0].focus({preventScroll:true});
  status.textContent="Versão do GitHub carregada. Revise os campos antes de salvar.";
});
async function loadConfig(){
  if(loading||loaded)return;
  loading=true;
  retry.setAttribute("aria-disabled","true");
  status.textContent="Carregando configurações…";
  const controller=new AbortController();
  const deadline=setTimeout(()=>controller.abort(),10000);
  try{
    const response=await fetch("creator.json",{cache:"no-store",signal:controller.signal});
    if(!response.ok)throw Error();
    const config=await response.json();
    if(!isConfig(config))throw Error();
    fillConfig(config);
    configFields.forEach(field=>field.disabled=false);
    download.disabled=false;
    if(button)button.disabled=false;
    if(document.activeElement===retry)configFields[0].focus({preventScroll:true});
    retry.hidden=true;
    status.textContent="Configurações carregadas.";
  }catch{
    status.textContent="Não foi possível carregar a configuração.";
    retry.hidden=false;
  }finally{
    clearTimeout(deadline);
    retry.removeAttribute("aria-disabled");
    loading=false;
  }
}
retry.addEventListener("click",loadConfig);
loadConfig();
download.addEventListener("click",()=>{
  if(!loaded)return;
  let data;
  try{data=configFile(pendingConfig||loaded,readForm());}
  catch(err){status.textContent=err.message;return;}
  const href=URL.createObjectURL(new Blob([data],{type:"application/json;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=href;
  link.download="creator.json";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(href),1000);
  status.textContent="Configuração preparada para download. Nada foi publicado.";
});
form.addEventListener("submit",async e=>{e.preventDefault();if(!loaded||pendingConfig||!button||!tokenField||button.disabled)return;let token=tokenField.value.trim();tokenField.value="";if(!token.startsWith("github_pat_")){status.textContent="Informe um token fine-grained válido.";return;}let changes;try{changes=readForm();}catch(err){status.textContent=err.message;return;}if(!confirm("Publicar os canais e a agenda no site?"))return;const submittedForm=configFormValues();button.disabled=true;const headers={Authorization:"Bearer "+token,Accept:"application/vnd.github+json","Content-Type":"application/json"};const api=async(path,method="GET",body)=>{const r=await fetch("https://api.github.com"+path,{headers,method,cache:"no-store",credentials:"omit",redirect:"error",body:body?JSON.stringify(body):undefined});if(!r.ok)throw Error("GitHub: "+r.status);return r.json()};try{status.textContent="Verificando conta…";const user=await api("/user");if(Number(user.id)!==237246274||String(user.login).toLowerCase()!=="gabrielteodoro7")throw Error("Conta não autorizada.");const path="/repos/GabrielTeodoro7/meu-site/contents/creator.json";const file=await api(path+"?ref=main");const old=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content.replace(/\s/g,"")),c=>c.charCodeAt(0))));if(!isConfig(old))throw Error("Configuração atual inválida no GitHub.");if(settingsSnapshot(old)!==settingsSnapshot(loaded)){
  pendingConfig=old;
  resolve.hidden=false;
  status.textContent="Os canais ou a agenda mudaram no GitHub. Baixe suas alterações e, quando quiser, carregue a versão encontrada para revisar. Nada foi publicado.";
  resolve.focus({preventScroll:true});
  return;
}const data=configFile(old,changes);const content=btoa(Array.from(new TextEncoder().encode(data),b=>String.fromCharCode(b)).join(""));await api(path,"PUT",{message:"Atualizar canais e agenda Creator",content,sha:file.sha,branch:"main"});loaded=JSON.parse(data);lastConfigForm=submittedForm;syncConfigLeaveGuard();status.textContent="Configuração salva. A página pública será atualizada pelo deploy.";}catch(err){status.textContent="Não foi possível salvar: "+err.message;}finally{token="";headers.Authorization="";button.disabled=Boolean(pendingConfig);}});
const clip=$("catalog-entry");
if(clip){
  const button=clip.querySelector("button"),feedback=clip.querySelector('[role="status"]');
  const snapshot=()=>JSON.stringify([...new FormData(clip)]);
  let pending=false,attempt=0;
  clip.addEventListener("submit",async e=>{
    e.preventDefault();
    if(pending)return;
    const initial=snapshot();
    pending=true;button.setAttribute("aria-disabled","true");
    feedback.textContent="Preparando exportação…";
    let timeout;
    try{
      const module=await Promise.race([
        import("./studio-catalog.js?v=1"+(attempt?"&retry="+attempt:"")),
        new Promise((_,reject)=>{timeout=setTimeout(reject,8000)})
      ]);
      if(snapshot()!==initial){feedback.textContent="Campos alterados. Confira e tente novamente.";return;}
      module.downloadVideo(clip,(pendingConfig||loaded)?.videos);
    }catch{attempt++;feedback.textContent="Não foi possível preparar o vídeo. Tente novamente.";}
    finally{clearTimeout(timeout);pending=false;button.removeAttribute("aria-disabled");}
  });
}
})();