// Local export only. No credentials, requests to the video providers or repository writes.
const providers=["kick.com","youtube.com","youtu.be","instagram.com","tiktok.com","twitch.tv"];
function videoURL(value){
  if(/[\s\x00-\x1f\x7f\\]/.test(value))return null;
  try{
    const u=new URL(value);
    if(u.protocol!=="https:"||u.username||u.password||u.port||
       !providers.some(h=>u.hostname===h||u.hostname.endsWith("."+h)))return null;
    return u;
  }catch{return null;}
}
function videoKey(u){
  const host=u.hostname.replace(/^www\./,"");
  let id=host==="youtu.be"?u.pathname.slice(1):
    ["youtube.com","m.youtube.com"].includes(host)?(u.pathname==="/watch"?u.searchParams.get("v"):
      u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)\/?$/)?.[1]):null;
  return /^[A-Za-z0-9_-]{11}$/.test(id||"")?"youtube:"+id:u.href;
}

export function downloadVideo(form,videos){
  const fields=form.elements,report=form.querySelector('[role="status"]');
  const fail=(field,message)=>{report.textContent=message;fields[field].focus();};
  const title=fields.title.value.trim(),raw=fields.url.value.trim(),url=videoURL(raw);
  if(!title||title.length>160)return fail("title","Informe o título do vídeo.");
  if(!url||raw.length>1000)return fail("url","Informe um link HTTPS de uma plataforma de vídeo aceita.");
  const category=fields.category.value,date=fields.date.value;
  if(!["games","resenha","lifestyle","fe"].includes(category))return fail("category","Escolha uma categoria.");
  const stamp=new Date(date+"T00:00:00Z");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(+stamp)||stamp.toISOString().slice(0,10)!==date)
    return fail("date","Informe a data do vídeo.");
  if(Array.isArray(videos)&&videos.some(v=>{
    const existing=typeof v?.url==="string"&&videoURL(v.url);
    return existing&&videoKey(existing)===videoKey(url);
  }))return fail("url","Este vídeo já está no catálogo. Revise a entrada existente.");
  const description=fields.description.value.trim();
  if(description.length>500)return fail("description","Use até 500 caracteres.");
  const entry={title,url:url.href,category,date};
  if(description)entry.description=description;
  const href=URL.createObjectURL(new Blob([JSON.stringify(entry,null,2)+"\n"],{type:"application/json;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=href;
  link.download="gt-video.json";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(href),1000);
  report.textContent="Entrada preparada. Nada foi publicado."+(!Array.isArray(videos)?" Catálogo indisponível: confira duplicatas antes de publicar.":"");
}
