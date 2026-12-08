(() => {
  const button = document.getElementById('gt-bot');
  if (!document.getElementById('gt-chat')?.showModal) return;
  let open;
  button.hidden = false;
  button.onclick = async () => {
    button.disabled = true;
    try {
      open ||= (await import('./jarvis-chat.js?v=2')).default();
      button.disabled = false;
      button.focus();
      open();
    } catch {
      button.disabled = false;
      button.setAttribute('aria-label','Tentar abrir J.A.R.V.I.S. novamente');
    }
  };
})();
