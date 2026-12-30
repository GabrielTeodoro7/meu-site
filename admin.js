(function () {
  "use strict";
  var form = document.getElementById("post-form");
  var output = document.getElementById("output");
  var statusEl = document.getElementById("status");
  var dateInput = document.getElementById("date");
  dateInput.value = new Date().toLocaleDateString("sv-SE");
  var lastFile = null;
  var download = document.getElementById("download-post");
  const entryDownload = document.getElementById("download-entry");
  const downloadArea=document.getElementById("post-downloads");
  const enableDownloads = ready => {
    download.disabled = entryDownload.disabled = !ready;
    downloadArea.hidden=!ready;
  };
  const indexEntry = ({date,title,text,category,url}) => ({date,title,text,category,url});
  var exportPanel = document.getElementById("post-export");
  var tokenField = document.getElementById("token");
  const configTokenField = document.getElementById("cfg-token");
  const publishButton = document.getElementById("publish");
  var editing=null;
  var deleting=false;
  var busy=false;
  const draftFields=["title","date","post-category","post-video","text"];
  const draftValues=()=>JSON.stringify(draftFields.map(id=>document.getElementById(id).value));
  let cleanDraft=draftValues();
  const hasUnsavedChanges=()=>draftValues()!==cleanDraft;
  function warnOnLeave(event){
    if(!hasUnsavedChanges())return;
    event.preventDefault();
    event.returnValue=true;
  }
  function syncLeaveGuard(){
    removeEventListener("beforeunload",warnOnLeave);
    if(hasUnsavedChanges())addEventListener("beforeunload",warnOnLeave);
  }
  const postState=p=>JSON.stringify([p.text??"",p.category||"resenha",p.url||""]);
  const maySwitchDraft=()=>!busy&&(draftValues()===cleanDraft||confirm("Descartar as alterações deste rascunho?"));
  function preview(){
    var title=document.getElementById("title").value;
    var text=document.getElementById("text").value;
    document.getElementById("preview-title").textContent=title||"Título da publicação";
    document.getElementById("preview-text").textContent=text||"Seu texto aparecerá aqui.";
    document.getElementById("preview-date").textContent=dateInput.value;
    document.getElementById("word-count").textContent=(text.trim()?text.trim().split(/\s+/).length:0)+" palavras";
    lastFile=null;
    enableDownloads(false);
    output.textContent="Gere o arquivo para ver a versão atual.";
  }
  form.addEventListener("input", e => {
    if(e.target.id==="token")return;
    const invalidated=lastFile!==null&&!deleting;
    deleting=false;
    preview();
    syncLeaveGuard();
    if(invalidated)statusEl.textContent="Rascunho alterado. Gere os arquivos novamente para baixar esta versão.";
  });
  preview();
  document.getElementById("cancel-edit").addEventListener("click",()=>{if(!maySwitchDraft())return;editing=null;deleting=false;lastFile=null;form.reset();dateInput.value=new Date().toLocaleDateString("sv-SE");cleanDraft=draftValues();syncLeaveGuard();preview();output.textContent="Nenhum post gerado ainda.";statusEl.textContent="Nova publicação.";});
  const draftFormat="universo-gt-draft-v1";
  const draftKeys=["title","date","category","url","text"];
  const localStatus=document.getElementById("draft-status");
  const importDraft=document.getElementById("import-draft");
  let importId=0;
  document.getElementById("export-draft").addEventListener("click",()=>{
    const values=JSON.parse(draftValues());
    const backup={format:draftFormat};
    draftKeys.forEach((key,i)=>backup[key]=values[i]);
    const object=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)+"\n"],{type:"application/json;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=object;
    link.download="gt-rascunho.json";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(object),1000);
    // A página não recebe confirmação de que o navegador salvou o arquivo.
    localStatus.textContent="Download solicitado. Confira se o arquivo foi salvo antes de sair. Nada foi publicado.";
  });
  document.getElementById("choose-draft").addEventListener("click",()=>{if(!busy)importDraft.click();});
  importDraft.addEventListener("change",async()=>{
    const file=importDraft.files?.[0], id=++importId;
    importDraft.value="";
    if(!file)return;
    localStatus.textContent="Verificando rascunho…";
    try{
      if(file.size>220*1024)throw Error();
      const backup=JSON.parse(await file.text());
      if(id!==importId)return;
      const limits=[160,10,16,1000,30000];
      if(!backup||typeof backup!=="object"||Object.keys(backup).length!==6||backup.format!==draftFormat||
        draftKeys.some((key,i)=>typeof backup[key]!=="string"||backup[key].length>limits[i])||
        !["resenha","games","fe","lifestyle"].includes(backup.category)||
        backup.date&&(!/^\d{4}-\d{2}-\d{2}$/.test(backup.date)||new Date(backup.date).toISOString().slice(0,10)!==backup.date))throw Error();
      if(!maySwitchDraft()){
        localStatus.textContent="Seu rascunho atual foi mantido.";
        return;
      }
      editing=null;
      deleting=false;
      clearTokens();
      draftFields.forEach((field,i)=>document.getElementById(field).value=backup[draftKeys[i]]);
      cleanDraft=draftValues();
      syncLeaveGuard();
      preview();
      statusEl.textContent="";
      localStatus.textContent="Rascunho aberto como nova publicação. Nada foi publicado.";
    }catch{
      if(id===importId)localStatus.textContent="Arquivo de rascunho inválido. Seu texto atual não foi alterado.";
    }
  });
  function clearTokens(){
    for (const field of [tokenField, configTokenField]) if (field) field.value="";
  }
  for(const [id,field] of [["post-direct",tokenField],["config-direct",configTokenField]]){
    const panel=document.getElementById(id);
    if(!panel||!field)continue;
    panel.addEventListener("toggle",()=>{
      if(!panel.open)field.value="";
    });
  }
  addEventListener("pagehide",clearTokens);
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)clearTokens();
  });
  const libraryRoot=document.getElementById("studio-posts");
  const libraryRetry=document.getElementById("studio-posts-retry");
  const libraryButton=libraryRetry.querySelector("button");
  let libraryLoading=false;
  let publishedPosts=null;
  const hasCollision=(title,date)=>publishedPosts?.some(p=>p?.date===date&&typeof p.title==="string"&&
    slugify(p.title)===slugify(title)&&!(editing?.date===p.date&&editing.title===p.title));
  function rejectCollision(focus){
    preview();
    statusEl.textContent="Esse título e essa data geram o mesmo arquivo de uma publicação existente. Troque o título ou a data, ou use Editar na lista.";
    if(focus)document.getElementById("title").focus();
  }
  async function loadLibrary(){
    if(libraryLoading)return;
    libraryLoading=true;
    libraryRoot.textContent="Carregando…";
    libraryButton.setAttribute("aria-disabled","true");
    const controller=new AbortController();
    const deadline=setTimeout(()=>controller.abort(),10000);
    try{
      const response=await fetch("posts.json",{cache:"no-store",signal:controller.signal});
      if(!response.ok)throw Error();
      const posts=await response.json();
      if(!Array.isArray(posts))throw Error();
      const root=libraryRoot;
      root.replaceChildren();
    posts.forEach(p=>{const row=document.createElement("article");row.className="studio-post-row";const title=document.createElement("strong");title.textContent=p.title;const date=document.createElement("span");date.textContent=p.date;const edit=document.createElement("button");edit.type="button";edit.className="btn ghost";edit.textContent="Editar";edit.onclick=()=>{if(!maySwitchDraft())return;editing={title:p.title,date:p.date,state:postState(p)};deleting=false;document.getElementById("title").value=p.title;dateInput.value=p.date;document.getElementById("text").value=p.text;document.getElementById("post-category").value=p.category||"resenha";document.getElementById("post-video").value=p.url||"";cleanDraft=draftValues();syncLeaveGuard();preview();statusEl.textContent="Editando publicação. Gere a nova versão antes de salvar.";form.scrollIntoView({block:"start"});};row.append(title,date,edit);if(publishButton&&tokenField){const remove=document.createElement("button");remove.type="button";remove.className="btn ghost";remove.textContent="Excluir";remove.onclick=()=>{if(!confirm("Excluir a publicação "+p.title+"?"))return;editing={title:p.title,date:p.date,state:postState(p)};deleting=true;enableDownloads(false);output.textContent="Nenhum arquivo para exportar. A ação atual é uma exclusão.";lastFile={title:p.title,date:p.date,path:"posts/"+p.date+"-"+slugify(p.title)+".md"};statusEl.textContent="Exclusão preparada. No editor, abra “Publicação direta com token” para revisar e confirmar.";};row.append(remove);}root.append(row);});
      publishedPosts=posts;
      if(lastFile&&!deleting&&hasCollision(lastFile.title,lastFile.date)){
        rejectCollision(downloadArea.contains(document.activeElement));
      }
      if(!posts.length)root.textContent="Nenhuma publicação.";
      if(document.activeElement===libraryButton)document.getElementById("studio-posts-title").focus();
      libraryRetry.hidden=true;
    }catch{
      libraryRoot.textContent="Não foi possível carregar as publicações.";
      libraryRetry.hidden=false;
    }finally{
      clearTimeout(deadline);
      libraryLoading=false;
      libraryButton.removeAttribute("aria-disabled");
    }
  }
  libraryButton.addEventListener("click",loadLibrary);
  loadLibrary();


  function slugify(s) {
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "post";
  }
  function b64(str) { return btoa(unescape(encodeURIComponent(str))); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var title = document.getElementById("title").value.trim();
    var date = dateInput.value;
    var text = document.getElementById("text").value.trim();
    if (!title || !text) {
      preview();
      statusEl.textContent = title ? "Escreva o texto do post para gerar os arquivos." : "Escreva um título para gerar os arquivos.";
      document.getElementById(title ? "text" : "title").focus();
      return;
    }
    var category=document.getElementById("post-category").value;
    var url=document.getElementById("post-video").value.trim();
    if(url){try{var u=new URL(url);if(u.protocol!=="https:"||u.username||u.password||u.port||!["kick.com","youtube.com","youtu.be","instagram.com","tiktok.com","twitch.tv"].some(h=>u.hostname===h||u.hostname.endsWith("."+h)))throw Error();}catch(e){statusEl.textContent="Informe um link HTTPS de uma plataforma de vídeo aceita.";return;}}
    var slug = slugify(title);
    var path = "posts/" + date + "-" + slug + ".md";
    if(hasCollision(title,date)){
      rejectCollision(true);
      return;
    }
    var content = "# " + title + "\n\n" + date + "\n\n" + text + "\n";
    lastFile = { path: path, content: content, title: title, date: date, text: text, category:category, url:url };
    const indexGuide=editing
      ? "Substitua a entrada de “"+editing.title+"” ("+editing.date+") em posts.json."
      : "Adicione uma entrada nova em posts.json sem sobrescrever a lista.";
    let markdownGuide="Adicione "+path+".";
    if(editing){
      const oldPath="posts/"+editing.date+"-"+slugify(editing.title)+".md";
      markdownGuide=oldPath===path
        ? "Atualize "+path+" ou adicione o arquivo se ele não existir."
        : "Revise a renomeação de "+oldPath+" para "+path+" no mesmo PR. Se o arquivo antigo não existir, adicione o novo.";
    }
    const instructions=document.getElementById("post-download-instructions");
    const nameGuide=publishedPosts===null
      ? " O Studio ainda não verificou a lista. Confira se o nome já existe no GitHub antes de publicar."
      : "";
    if(instructions)instructions.textContent="Nada foi enviado. "+indexGuide+" "+markdownGuide+nameGuide;
    output.textContent = "Arquivo: " + path + "\n\n" + content +
      "\n--- " + indexGuide + " ---\n" +
      JSON.stringify(indexEntry(lastFile), null, 2);
    statusEl.textContent = "Arquivo gerado. Você pode baixá-lo sem informar um token.";
    enableDownloads(true);
    exportPanel.open=true;
    download.focus();
  });

  function saveLocal(filename, content, type) {
    const object=URL.createObjectURL(new Blob([content],{type}));
    const link=document.createElement("a");
    link.href=object;
    link.download=filename;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(object),1000);
  }

  download.addEventListener("click", function () {
    if(!lastFile||deleting)return;
    saveLocal(lastFile.path.split("/").pop(),lastFile.content,"text/markdown;charset=utf-8");
  });
  entryDownload.addEventListener("click", function () {
    if(!lastFile||deleting)return;
    const filename=lastFile.path.split("/").pop().replace(/\.md$/,"-entrada.json");
    saveLocal(filename,JSON.stringify(indexEntry(lastFile),null,2)+"\n","application/json;charset=utf-8");
  });

  if (publishButton && tokenField) publishButton.addEventListener("click", function () {
    if(busy)return;
    var token = tokenField.value.trim();
    tokenField.value="";
    if (!lastFile) { statusEl.textContent = "Gere o arquivo do post primeiro."; return; }
    if (!token) { statusEl.textContent = "Cole seu token do GitHub para publicar direto."; return; }
    if(!token.startsWith("github_pat_")){document.getElementById("token").value="";statusEl.textContent="Use um token fine-grained do GitHub.";return;}
    if(!confirm(deleting?"Confirmar exclusão definitiva?":"Confirmar publicação no GitHub?")){document.getElementById("token").value="";return;}
    busy=true;
    statusEl.textContent = "Verificando identidade no GitHub…";
    var button=document.getElementById("publish");
    button.disabled=true;
    var post=Object.assign({},lastFile); var original=editing&&Object.assign({},editing); var removeOnly=deleting;
    const submittedDraft=draftValues();
    var base="https://api.github.com/repos/GabrielTeodoro7/meu-site";
    var headers={"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","Content-Type":"application/json"};
    async function api(path,method,body){
      var response=await fetch(base+path,{method:method||"GET",headers:headers,body:body?JSON.stringify(body):undefined,cache:"no-store",credentials:"omit",redirect:"error"});
      if(!response.ok)throw new Error("GitHub: "+response.status);
      return response.json();
    }
    (async function(){
      var identity=await fetch("https://api.github.com/user",{headers:headers,cache:"no-store",credentials:"omit",redirect:"error"});
      if(!identity.ok)throw new Error("Token inválido, expirado ou revogado");
      var user=await identity.json();
      if(Number(user.id)!==237246274||String(user.login).toLowerCase()!=="gabrielteodoro7")throw new Error("Conta não autorizada neste painel");
      statusEl.textContent="Identidade confirmada. Salvando alteração…";
      var ref=await api("/git/ref/heads/main");
      var head=ref.object.sha;
      var commit=await api("/git/commits/"+head);
      var index=await api("/contents/posts.json?ref="+head);
      var bytes=Uint8Array.from(atob(index.content.replace(/\s/g,"")),function(c){return c.charCodeAt(0);});
      var posts=JSON.parse(new TextDecoder().decode(bytes));
      if(!Array.isArray(posts))throw new Error("Formato inválido de posts.json");
      var changes=[], previous=null;
      if(original){
        var idx=posts.findIndex(p=>p.date===original.date&&p.title===original.title);
        if(idx<0||postState(posts[idx])!==original.state){
          statusEl.textContent="A publicação mudou no GitHub. Nada foi alterado. Se você editou o texto, baixe seu rascunho antes de atualizar a página.";
          return;
        }
        previous=posts.splice(idx,1)[0];
        var oldPath="posts/"+original.date+"-"+slugify(original.title)+".md";
        if(removeOnly||oldPath!==post.path){
          try{await api("/contents/"+oldPath+"?ref="+head);changes.push({path:oldPath,mode:"100644",type:"blob",sha:null});}
          catch(e){if(e.message!=="GitHub: 404")throw e;}
        }
      }
      if(!removeOnly){
        if(posts.some(p=>p.date===post.date&&slugify(p.title)===slugify(post.title)))throw Error("Já existe uma publicação com este título e data.");
        posts.unshift({...previous,date:post.date,title:post.title,text:post.text,category:post.category||"resenha",url:post.url||""});
        changes.push({path:post.path,mode:"100644",type:"blob",content:post.content});
      }
      posts.sort(function(a,b){return b.date.localeCompare(a.date);});
      var tree=await api("/git/trees","POST",{base_tree:commit.tree.sha,tree:changes.concat([{path:"posts.json",mode:"100644",type:"blob",content:JSON.stringify(posts,null,2)+"\n"}])});
      var next=await api("/git/commits","POST",{message:(removeOnly?"Excluir post: ":original?"Editar post: ":"Novo post: ")+post.title,tree:tree.sha,parents:[head]});
      await api("/git/refs/heads/main","PATCH",{sha:next.sha,force:false});
      if(!removeOnly){cleanDraft=submittedDraft;syncLeaveGuard();}
      statusEl.textContent="Alteração salva! Aguarde o deploy do GitHub Pages e atualize a página."; editing=null; deleting=false;
      document.getElementById("token").value="";
      lastFile=null;
      enableDownloads(false);
    })().catch(function(err){statusEl.textContent="Não foi possível publicar: "+err.message+". Confira as permissões ou tente novamente.";}).finally(function(){document.getElementById("token").value="";token="";headers.Authorization="";busy=false;button.disabled=false;});
  });
})();
