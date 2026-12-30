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
  let reading=null;
  let mic;
  let stopReading=()=>{};
  const stopVoice=()=>{stopReading();cancelDictation()};
  if (synth) {
    const localVoice = () => synth.getVoices().find(v=>v.localService && /^pt[-_]BR$/i.test(v.lang));
    function finish(){
      reading=null;
      read.textContent='Ouvir resposta';
    }
    function stop(){
      if(!reading)return;
      finish(); // A late callback from this utterance must not affect a new one.
      try{synth.cancel()}catch{notice.textContent='Não consegui interromper a leitura neste dispositivo.'}
    }
    stopReading=stop;
    const read = control('Ouvir resposta',()=>{
      if(reading) return stop();
      const voice=localVoice();
      const answer=log.querySelector('p:not(.gt-ask):last-of-type');
      if(!dialog.open || document.hidden || !answer || !voice || mic) return;
      try{
        const speech=new SpeechSynthesisUtterance(answer.firstChild.textContent);
        speech.lang='pt-BR';
        speech.voice=voice;
        speech.onend=()=>{if(reading===speech)finish()};
        speech.onerror=()=>{
          if(reading!==speech)return;
          finish();
          notice.textContent='Não consegui ler a resposta neste dispositivo.';
        };
        reading=speech;
        notice.textContent='';
        read.textContent='Parar leitura';
        synth.speak(speech);
      }catch{
        stop();
        notice.textContent='Não consegui ler a resposta neste dispositivo.';
      }
    });
    const refresh=()=>{read.hidden=!localVoice();read.style.display=read.hidden?'none':''};
    refresh();
    synth.addEventListener('voiceschanged',refresh);
    dialog.addEventListener('close',stop);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
    window.addEventListener('pagehide',stop);
  }
  if(!Recognition?.available || !('processLocally' in Recognition.prototype)) return stopVoice;
  let timer;
  try {
    const state=await Promise.race([
      Recognition.available({langs:['pt-BR'],processLocally:true}),
      new Promise(resolve=>{timer=setTimeout(()=>resolve('timeout'),5000)})
    ]);
    if(state==='timeout')notice.textContent='Não foi possível verificar o ditado local. Você pode digitar.';
    if(state!=='available')return stopVoice;
  }catch{return stopVoice}finally{clearTimeout(timer)}
  function cancelDictation(){
    const session=mic;
    if(!session) return;
    mic=null; // Ignore all later events from this session before asking the browser to stop.
    dictate.textContent='Ditar pergunta';
    try{session.abort()}catch{notice.textContent='Microfone indisponível. Você pode digitar.'}
  }
  const dictate=control('Ditar pergunta',()=>{
    if(reading || !dialog.open || document.hidden) return;
    if(mic){cancelDictation();return}
    let session;
    try{
      session=new Recognition();
      session.lang='pt-BR';
      session.processLocally=true;
      if(session.processLocally!==true)throw new Error('local-only');
    }catch{notice.textContent='Microfone indisponível. Você pode digitar.';return}
    mic=session;
    session.onresult=event=>{
      if(dialog.open && !document.hidden && session===mic){
        input.value=event.results[0][0].transcript.slice(0,input.maxLength);
        input.focus();
      }
    };
    session.onend=()=>{if(session===mic){mic=null;dictate.textContent='Ditar pergunta'}};
    session.onerror=e=>{
      if(session!==mic)return;
      // Some browsers report an error without delivering a separate end event.
      cancelDictation();
      if(dialog.open && e.error!=='aborted') notice.textContent='Microfone indisponível. Você pode digitar.';
    };
    notice.textContent='';
    dictate.textContent='Parar ditado';
    try{session.start()}catch{session.onerror({})}
  });
  // Once the visitor edits by hand, a late transcript must not replace it.
  input.addEventListener('input',cancelDictation);
  // Mobile browsers may keep the dialog open when the page goes to the background.
  document.addEventListener('visibilitychange',()=>{if(document.hidden) cancelDictation()});
  window.addEventListener('pagehide',cancelDictation);
  dialog.addEventListener('close',()=>{cancelDictation();notice.textContent=''});
  return stopVoice;
}
