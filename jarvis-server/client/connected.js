import {attachMic} from './mic.js';

export function attachConnected({chat, input, receive}) {
  const ready = chat.dataset.connected === 'true';
  const demo = chat.dataset.demo === 'true';
  const footer = chat.querySelector('footer');
  const status = footer.querySelector('small');
  status.setAttribute('role','status');
  const button = text => {
    const control = document.createElement('button');
    control.className = 'btn ghost'; control.type = 'button';
    control.textContent = text; control.hidden = true;
    footer.insertBefore(control,status);
    return control;
  };
  const play = button('Ouvir resposta'), toggle = button('Ativar IA da OpenAI');
  const record = button('Gravar pergunta'), send = button('Transcrever'), discard = button('Descartar gravação');
  const audio = document.createElement('audio');
  audio.controls = true; audio.hidden = true; audio.style.maxWidth = '100%';
  audio.setAttribute('aria-label','Áudio da resposta'); footer.append(audio);
  let connect = false;
  toggle.hidden = !ready;
  const navigation = { '#aovivo':'Abrir Ao Vivo', '#gt-arcade':'Abrir Arcade', '#conteudo':'Abrir Melhores momentos', '#resenha':'Abrir a Resenha', '#fe':'Abrir Fé Católica', '#lifestyle':'Abrir Lifestyle', 'pro.html':'Abrir Modo Pro' };
  let replyId, sound, soundUrl, active, questionEpoch = 0, voiceEpoch = 0;
  const idle = () => demo ? 'Simulação local: nenhum áudio sai deste computador; a voz é um sinal de teste.' : connect ? 'IA da OpenAI ativa · não envie dados pessoais.' : ready ? 'Se ativar, suas perguntas serão enviadas à OpenAI. A voz é gerada por IA.' : 'Prévia em texto · usa dados públicos do GT. Sem voz ou microfone. Suas perguntas ficam neste navegador.';
  function stop() {
    voiceEpoch++;
    active?.abort();
    active = null;
    if (sound) { sound.onended = null; sound.pause(); sound.removeAttribute('src'); sound.hidden = true; sound = null; }
    if (soundUrl) { URL.revokeObjectURL(soundUrl); soundUrl = null; }
    play.textContent = 'Ouvir resposta';
  }
  function request(kind, data, parse) {
    const controller = new AbortController();
    active = controller;
    const timer = setTimeout(() => controller.abort(), 12000);
    return fetch('./api/jarvis/' + kind, {
      method:'POST', headers:{'Content-Type':'application/json','X-GT-Jarvis-Consent':'1'},
      body:JSON.stringify(data), signal:controller.signal, credentials:'same-origin'
    }).then(r => { if (!r.ok) throw new Error(); return parse(r); })
      .finally(() => { clearTimeout(timer); if (active === controller) active = null; });
  }
  const micButton = record;
  const mic = attachMic({
    button:micButton,
    send, discard,
    allowed:() => connect && chat.open,
    describe:text => { status.textContent = demo && text.startsWith('Enviando') ? 'Simulando a transcrição local…' : text; },
    receive:text => { input.value = text.trim().slice(0,input.maxLength); input.focus(); },
    transcribe:async (blob, signal) => {
      const r = await fetch('./api/jarvis/transcribe', {
        method:'POST', headers:{'Content-Type':blob.type,'X-GT-Jarvis-Consent':'1'},
        credentials:'same-origin', body:blob, signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])
      });
      if (!r.ok) throw new Error();
      return r.json();
    }
  });
  function setConnected(value) {
    questionEpoch++;
    stop(); replyId = null; play.hidden = true;
    connect = value && ready;
    if (!connect) mic.cancel();
    micButton.hidden = !connect || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder;
    toggle.textContent = connect ? 'Desativar IA da OpenAI' : 'Ativar IA da OpenAI';
    toggle.setAttribute('aria-pressed',String(connect));
    status.textContent = idle();
  }
  toggle.onclick = () => setConnected(!connect);
  chat.addEventListener('close', () => setConnected(false));
  window.addEventListener('pagehide', () => setConnected(false));
  document.addEventListener('visibilitychange', () => { if (document.hidden) setConnected(false); });
  play.onclick = async () => {
    if (!replyId) return;
    if (sound || active) { stop(); status.textContent = idle(); return; }
    mic.cancel();
    const expected = replyId, voice = ++voiceEpoch;
    play.textContent = 'Parar voz';
    status.textContent = 'Preparando a voz da OpenAI…';
    try {
      const blob = await request('voice',{replyId:expected},r => r.blob());
      if (!/^audio\//.test(blob.type)) throw new Error();
      if (!chat.open || expected !== replyId || voice !== voiceEpoch) return;
      soundUrl = URL.createObjectURL(blob);
      sound = audio;
      sound.src = soundUrl;
      sound.onended = () => { stop(); status.textContent = idle(); };
      status.textContent = demo ? 'Sinal sonoro de teste, não é a voz da OpenAI.' : 'Falando · voz gerada por IA';
      await sound.play();
    } catch (e) {
      if (!chat.open || voice !== voiceEpoch) return;
      if (e.name === 'NotAllowedError' && sound) {
        sound.hidden = false; status.textContent = 'Toque no player para ouvir a voz gerada por IA.'; return;
      }
      stop(); status.textContent = 'Não consegui tocar a voz da OpenAI. A resposta continua no chat.';
    }
  };

  function resetReply() {
    questionEpoch++;
    mic.cancel(); stop(); replyId = null; play.hidden = true;
    status.textContent = idle();
  }
  async function sendQuestion(question, fallback) {
    resetReply();
    const epoch = questionEpoch;
    status.textContent = 'Consultando…';
    try {
      const result = await request('chat',{question},r => r.json());
      if (!chat.open || !connect || epoch !== questionEpoch) return;
      if (typeof result.text !== 'string' || !result.text.trim()) throw new Error();
      replyId = typeof result.replyId === 'string' ? result.replyId : null;
      play.hidden = !replyId;
      receive(result.text.slice(0,1000),Object.hasOwn(navigation,result.action) ? [navigation[result.action],result.action] : null);
      status.textContent = idle();
    } catch {
      if (!chat.open || !connect || epoch !== questionEpoch) return;
      status.textContent = 'Conexão com a IA indisponível; usando as informações do site.';
      fallback();
    }
  }
  setConnected(false);
  return {active:() => connect && chat.open,resetReply,sendQuestion};
}
