export function setup(loadConfig,repaint){
  const broadcast=document.getElementById('live-links');
  const status=document.getElementById('live-status');
  const date=document.getElementById('next-live');
  const countdown=document.getElementById('live-countdown');
  const retry=document.createElement('button');
  retry.className='btn ghost';
  retry.type='button';
  retry.textContent='Tentar carregar agenda e canais novamente';
  broadcast.after(retry);
  retry.onclick=async()=>{
    if(retry.getAttribute('aria-disabled')==='true')return;
    retry.setAttribute('aria-disabled','true');
    status.textContent='Carregando agenda…';
    try{
      await loadConfig(()=>{
        broadcast.replaceChildren();
        status.textContent='Agenda a definir';
        status.dataset.livePhase='unknown';
        date.textContent='A definir';
        countdown.textContent='A agenda será atualizada quando houver uma transmissão confirmada.';
      });
      repaint();
      if(document.activeElement===retry){
        const target=broadcast.querySelector('a')||date;
        if(target===date)date.tabIndex=-1;
        target.focus({preventScroll:true});
      }
      retry.remove();
    }catch{
      status.textContent='Agenda indisponível';
      retry.removeAttribute('aria-disabled');
    }
  };
}
