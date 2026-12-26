// Only the channel authorized for Universo GT; never turn user input into an embed URL.
export function mount(section){
  const config="https://player.kick.com/souoth?autoplay=false&muted=true";
  const panel=document.createElement("div");
  panel.className="card";
  panel.style.marginBlockStart="16px";
  const title=document.createElement("h3");
  title.textContent="Assista aqui";
  title.tabIndex=-1;
  const notice=document.createElement("p");
  notice.className="muted";
  notice.textContent="O player oficial exibe a transmissão quando ela está no ar.";
  const frame=document.createElement("iframe");
  frame.title="Player oficial da KICK: transmissão do TH";
  frame.loading="lazy";
  frame.referrerPolicy="no-referrer";
  frame.allowFullscreen=true;
  frame.allow="fullscreen; camera 'none'; microphone 'none'; geolocation 'none'";
  Object.assign(frame.style,{display:"block",width:"100%",aspectRatio:"16 / 9",height:"auto",minHeight:"180px",border:"0",borderRadius:"12px",background:"#171618"});
  frame.src=config;
  const fallback=document.createElement("a");
  fallback.className="btn ghost";
  fallback.href="https://kick.com/souoth";
  fallback.target="_blank";
  fallback.rel="noopener noreferrer";
  fallback.textContent="Abrir o canal na KICK ↗";
  fallback.style.marginBlockStart="12px";
  panel.append(title,notice,frame,fallback);
  section.append(panel);
  return title;
}
