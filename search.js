(function(){
  function normalize(s){return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
  function bind(inputId,containerId,projects){
    const input=document.getElementById(inputId),container=document.getElementById(containerId);
    if(!input||!container)return;
    const featured=projects&&document.getElementById("featured-projects");
    const finder=input.closest("[data-search]");
    if(finder?.dataset.searchReady)return;
    const retry=finder?.querySelector("[data-search-retry]");
    let status=finder?.querySelector("[data-search-status]");
    if(!status){
      status=document.createElement("p");
      status.className="muted";
      status.setAttribute("role","status");
      input.after(status);
    }
    if(finder)finder.dataset.searchReady="true";
    if(retry){
      if(document.activeElement===retry)input.focus({preventScroll:true});
      retry.hidden=true;
    }
    const repoKey=item=>{
      const link=item.querySelector("a");
      return link&&link.pathname.replace(/\/$/,"").toLowerCase();
    };
    function filter(){
      const q=normalize(input.value.trim()), selected=new Set();
      const terms=q?q.split(/\s+/):[];
      let count=0;
      for(const group of [featured,container]){
        if(!group)continue;
        let visible=0;
        for(const item of group.querySelectorAll("article")){
          const key=featured?repoKey(item):null;
          const haystack=q?normalize(item.textContent):"";
          const match=!q||(terms.every(term=>haystack.includes(term))&&(!key||!selected.has(key)));
          item.hidden=!match;
          if(match){
            if(key)selected.add(key);
            visible++;
          }
        }
        if(group===featured)group.hidden=Boolean(q&&!visible);
        count+=visible;
      }
      const state=container.dataset.listState;
      let message="";
      if(q && projects){
        const highlights=count===1?"1 destaque encontrado. ":count?count+" destaques encontrados. ":"";
        if(state==="loading")message=highlights+"Buscando também na lista do GitHub…";
        else if(state==="failed")message=(highlights||"Nenhum destaque corresponde. ")+"A lista do GitHub está indisponível.";
        else message=count===1?"1 projeto encontrado":count?count+" projetos encontrados":"Nenhum projeto encontrado na lista disponível.";
      }else if(q){
        if(state==="loading")message="Carregando publicações para a busca…";
        else if(state==="failed")message="A busca fica indisponível até a Resenha carregar.";
        else if(state==="loaded")message=count===1?"1 publicação encontrada":count?count+" publicações encontradas":"Nenhuma publicação encontrada.";
      }
      if(status.textContent!==message)status.textContent=message;
    }
    input.addEventListener("input",filter);
    new MutationObserver(filter).observe(container,{childList:true,attributes:true,attributeFilter:["data-list-state"]});
    filter();
  }
  bind("repo-search","repos",true);
  bind("post-search","posts",false);
})();
