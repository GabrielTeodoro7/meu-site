const MAX_BYTES = 256 * 1024;
const LIMIT_MS = 10000;
const supported = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];

export function attachMic({button,send,discard,describe,transcribe,receive,allowed}) {
  let recorder, stream, timer, file, job, epoch = 0, loading = false;
  const stopTracks = (target = stream) => target?.getTracks().forEach(track => track.stop());
  function refresh() {
    button.textContent = recorder?.state === 'recording' ? 'Parar gravação' : 'Gravar pergunta';
    button.disabled = loading || Boolean(job);
    send.hidden = discard.hidden = !file;
    send.disabled = Boolean(job);
    discard.disabled = false;
  }
  function cancel() {
    epoch++;
    clearTimeout(timer);
    loading = false;
    job?.abort();
    job = null;
    if (recorder?.state === 'recording') recorder.stop();
    recorder = null;
    stopTracks(); stream = null; file = null;
    refresh();
  }
  function stopRecording() {
    clearTimeout(timer);
    if (recorder?.state === 'recording') recorder.stop();
    stopTracks(); stream = null;
  }
  button.onclick = async () => {
    if (!allowed()) return;
    if (recorder?.state === 'recording') { stopRecording(); refresh(); return; }
    if (loading || job) return;
    const type = supported.find(x => MediaRecorder.isTypeSupported(x));
    if (!type) { describe('Não consegui gravar neste navegador. Você pode digitar.'); return; }
    cancel();
    const mine = epoch;
    loading = true; refresh(); describe('Aguardando permissão do microfone…');
    let input;
    try {
      input = await navigator.mediaDevices.getUserMedia({audio:true});
      if (mine !== epoch || !allowed()) { stopTracks(input); return; }
      stream = input;
      const chunks = [];
      let bytes = 0;
      recorder = new MediaRecorder(stream, {mimeType:type,audioBitsPerSecond:48000});
      recorder.ondataavailable = e => {
        if (mine !== epoch || !e.data.size) return;
        bytes += e.data.size;
        if (bytes > MAX_BYTES) { cancel(); describe('A gravação ficou grande demais. Tente falar por menos tempo.'); return; }
        chunks.push(e.data);
      };
      recorder.onstop = () => {
        if (mine !== epoch) return;
        stopTracks(); stream = null;
        file = bytes ? new Blob(chunks,{type}) : null;
        recorder = null;
        refresh();
        describe(file ? 'Gravação pronta. Só será enviada à OpenAI ao tocar em Transcrever.' : 'Nenhum áudio gravado.');
      };
      recorder.onerror = () => { if (mine === epoch) { cancel(); describe('Falha ao gravar. Você pode digitar.'); } };
      recorder.start(250);
      timer = setTimeout(stopRecording,LIMIT_MS);
      loading = false; refresh(); describe('Microfone ligado por até 10 segundos.');
    } catch {
      stopTracks(input);
      if (mine !== epoch) return;
      cancel(); describe('Microfone não disponível. Você pode digitar.');
    }
  };
  discard.onclick = () => { cancel(); describe('Gravação descartada.'); };
  send.onclick = async () => {
    if (!allowed() || !file || job) return;
    const mine = epoch;
    job = new AbortController();
    refresh();
    describe('Enviando o trecho para transcrição pela OpenAI…');
    try {
      const result = await transcribe(file, job.signal);
      if (mine !== epoch || !allowed()) return;
      if (typeof result.text !== 'string' || !result.text.trim()) throw new Error();
      receive(result.text);
      file = null;
      describe('Confira a transcrição e toque em Enviar quando estiver pronta.');
    } catch {
      if (mine === epoch) describe('Não consegui transcrever. Você pode tentar novamente ou digitar.');
    } finally {
      if (mine === epoch) { job = null; refresh(); }
    }
  };
  refresh();
  return {cancel};
}
