// Only offer on-device Portuguese voices and on-device recognition.
// Never request a language installation or start listening without a click.
export async function attachVoice(dialog, form, input, log) {
  const synth = window.speechSynthesis;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const tools = document.createElement('div');
  tools.className='voice-tools';
  const notice = document.createElement('small');
  notice.setAttribute('role','status');
  function control(text, handler) {
    const button = document.createElement('button');
    button.type='button';
    button.className='btn ghost';
    button.textContent=text;
    button.onclick=handler;
    tools.append(button);
    return button;
  }
  tools.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';
  form.after(tools,notice);
  notice.textContent='A voz requer recursos locais em português do Brasil.';
  let reading=false;
  let mic;
  if (synth) {
    const localVoice = () => synth.getVoices().find(v=>v.localService && /^pt[-_]BR$/i.test(v.lang));
    function stop(){
      if(reading) synth.cancel();
      reading=false;
      read.textContent='Ouvir resposta';
    }
    const read = control('Ouvir resposta',()=>{
      if(reading) return stop();
      const voice=localVoice();
      const answer=log.querySelector('p:not(.gt-ask):last-of-type');
      if(!answer || !voice || mic) return;
      const speech=new SpeechSynthesisUtterance(answer.firstChild.textContent);
      speech.lang='pt-BR';
      speech.voice=voice;
      speech.onend=stop;
      speech.onerror=()=>{stop();notice.textContent='Não consegui ler a resposta neste dispositivo.'};
      reading=true;
      read.textContent='Parar leitura';
      synth.speak(speech);
    });
    const refresh=()=>{read.hidden=!localVoice();read.style.display=read.hidden?'none':''};
    refresh();
    synth.addEventListener('voiceschanged',refresh);
    dialog.addEventListener('close',stop);
  }
  if(!Recognition?.available || !('processLocally' in Recognition.prototype)) return;
  try {
    if(await Recognition.available({langs:['pt-BR'],processLocally:true})!=='available') return;
  }catch{return}
  const dictate=control('Ditar pergunta',()=>{
    if(reading) return;
    if(mic){mic.abort();return}
    const session=new Recognition();
    session.lang='pt-BR';
    session.processLocally=true;
    if(session.processLocally!==true) return;
    mic=session;
    session.onresult=event=>{
      if(dialog.open && session===mic){
        input.value=event.results[0][0].transcript.slice(0,input.maxLength);
        input.focus();
      }
    };
    session.onend=()=>{mic=null;dictate.textContent='Ditar pergunta'};
    session.onerror=e=>{if(dialog.open && e.error!=='aborted') notice.textContent='Microfone indisponível. Você pode digitar.'};
    notice.textContent='';
    dictate.textContent='Parar ditado';
    try{session.start()}catch{session.onend();session.onerror({})}
  });
  dialog.addEventListener('close',()=>{mic?.abort();notice.textContent=''});
}
