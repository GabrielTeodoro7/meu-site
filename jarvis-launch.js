(() => {
  const button = document.getElementById('gt-bot');
  const dialog = document.getElementById('gt-chat');
  const status = document.getElementById('gt-bot-status');
  if (!dialog?.showModal) return;
  let open, drag, point, skip, failures=0, loading=false;
  const dockControls = document.getElementById('gt-bot-dock-control');
  const dockStatus = document.getElementById('gt-bot-dock-status');
  const positionKey = 'gt:jarvis:position';
  function restorePosition() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(positionKey));
      if (Array.isArray(saved) && saved.length === 2 && saved.every(Number.isFinite)) {point=saved;draw();}
    } catch { /* The launcher also works when site storage is unavailable. */ }
  }
  function rememberPosition() {
    try {
      if (point) sessionStorage.setItem(positionKey,JSON.stringify(point));
      else sessionStorage.removeItem(positionKey);
    } catch { /* Moving the launcher remains independent of storage. */ }
  }
  const clearStatus=()=>{if(status)status.textContent='';};
  button.addEventListener('blur',clearStatus);
  addEventListener('hashchange',clearStatus);
  const defaultLabel=button.getAttribute("aria-label");
  const clamp = (n, limit) => Math.max(8, Math.min(n, limit - 64));
  const fit = (x,y) => [clamp(x,document.documentElement.clientWidth),clamp(y,innerHeight)];
  const draw = () => {
    const [x,y]=fit(...point);
    button.style.inset=y+'px auto auto '+x+'px';
  };
  const move = (x,y) => {
    point=fit(x,y);
    draw();
  };
  function resetPosition() {
    point=null;
    button.style.inset='';
    rememberPosition();
  }
  dockControls.querySelector('button').onclick = () => {
    resetPosition();
    dialog.querySelector('[data-close]').focus();
    dockControls.hidden=true;
    dockStatus.textContent='Rosto de volta ao canto.';
  };
  restorePosition();
  button.hidden = false;
  button.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    const {left,top}=button.getBoundingClientRect();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,left,top};
    skip=false;
    button.setPointerCapture(e.pointerId);
  };
  button.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if (!skip && Math.hypot(dx,dy)<7) return;
    skip=true;
    button.dataset.drag='';
    move(drag.left+dx,drag.top+dy);
  };
  button.onpointerup = e => {
    if (drag?.id === e.pointerId && e.pointerType === 'touch' && !skip) {
      skip=true;
      launch();
    }
  };
  button.onlostpointercapture = () => {
    if (button.hasAttribute('data-drag')) rememberPosition();
    drag=null;
    delete button.dataset.drag;
  };
  button.onkeydown = e => {
    const delta={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];
    if (e.key==='Home') { e.preventDefault(); resetPosition(); }
    else if (delta) {
      e.preventDefault();
      const {left,top}=button.getBoundingClientRect();
      move(left+delta[0],top+delta[1]);
      rememberPosition();
    }
  };
  addEventListener('resize',()=>{if(point)draw()});
  button.onclick = e => { if (!e.detail || !skip) launch(); };
  let style, cancelStyle;
  function loadStyle() {
    return style ||= new Promise((resolve,reject)=>{
      const link=document.createElement('link');
      link.rel='stylesheet';
      link.href='./jarvis-dialog.css?v=3'+(failures?'&retry='+failures:'');
      const clearHandlers=()=>{link.onload=link.onerror=null;cancelStyle=null;};
      link.onload=()=>{clearHandlers();resolve();};
      cancelStyle=link.onerror=()=>{
        clearHandlers();
        link.remove();
        style=null;
        reject(Error('Jarvis CSS'));
      };
      document.head.append(link);
    });
  }
  async function launch() {
    if (loading || dialog.open) return;
    loading=true;
    clearStatus();
    const pending=new AbortController(),opt={signal:pending.signal,capture:true},start=location.href;
    let left=false;
    // WebKit can restore fragment focus while a lazy module loads.
    const stillHere=()=>{
      const el=document.activeElement;
      return !document.hidden&&!left&&start===location.href&&
        (el===button||el===document.body||"#"+el?.id===location.hash);
    };
    addEventListener('pointerdown',e=>{if(!button.contains(e.target))left=true},opt);
    addEventListener('keydown',e=>{if(e.key==='Tab'||e.key==='Escape')left=true},opt);
    // Touch can send its compatibility focus event after pointerup.
    button.focus({preventScroll:true});
    button.setAttribute("aria-busy","true");
    try {
      // An unsuccessful import is cached by the document. Retry at a fresh URL.
      const moduleUrl='./jarvis-chat.js?v=33'+(failures?'&retry='+failures:'');
      let deadline;
      const [,module]=await Promise.race([
        Promise.all([loadStyle(),open?null:import(moduleUrl)]),
        new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error('Jarvis timeout')),8000);})
      ]).finally(()=>clearTimeout(deadline));
      open ||= module.default();
      button.setAttribute('aria-label',defaultLabel);
      if(!stillHere())return;
      dockControls.hidden=!point;
      dockStatus.textContent='';
      open();
    } catch {
      cancelStyle?.();
      failures++;
      button.setAttribute('aria-label','Tentar abrir J.A.R.V.I.S. novamente');
      if(status&&stillHere())status.textContent='O guia não abriu. Selecione o rosto para tentar de novo.';
    } finally {
      pending.abort();
      loading=false;
      button.removeAttribute('aria-busy');
    }
  }
  // O Modo Pro não carrega o guia: manda quem quer perguntar para cá, com a conversa aberta.
  if (location.hash==='#gt-chat') launch();
})();
