const {test,expect}=require('@playwright/test');
const {readFile}=require('node:fs/promises');
const {join}=require('node:path');

test('a leitura local para ao sair da aba e ignora callbacks antigos',async()=>{
  // Fake only the OS speech service and the few DOM operations used by the module.
  class Element extends EventTarget {
    constructor(){super();this.children=[];this.style={}}
    append(node){this.children.push(node)}
    setAttribute(){}
  }
  const document=new EventTarget();
  document.createElement=()=>new Element();
  const window=new EventTarget(), synth=new EventTarget();
  const spoken=[];
  let cancels=0,tools;
  synth.getVoices=()=>[{localService:true,lang:'pt-BR'}];
  synth.speak=item=>spoken.push(item);
  synth.cancel=()=>{cancels++};
  window.speechSynthesis=synth;
  const dialog=new EventTarget();
  dialog.open=true;
  const form={after(node){tools=node}},log={querySelector:()=>({firstChild:{textContent:'Mensagem de teste'}})};
  const keys={window,document,SpeechSynthesisUtterance:class {constructor(text){this.text=text}}};
  const previous=Object.keys(keys).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
  try{
    for(const [key,value] of Object.entries(keys))Object.defineProperty(globalThis,key,{configurable:true,value});
    const source=await readFile(join(__dirname,'../assets/serra/voice.js'));
    const voice=await import('data:text/javascript;base64,'+source.toString('base64'));
    await voice.attachVoice(dialog,form,null,log);
    const [button]=tools.children;
    button.onclick();
    expect(button.textContent).toBe('Parar leitura');
    document.hidden=true;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(button.textContent).toBe('Ouvir resposta');
    expect(cancels).toBe(1);
    document.hidden=false;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(spoken).toHaveLength(1);
    button.onclick();
    spoken[0].onend();
    expect(button.textContent).toBe('Parar leitura');
    window.dispatchEvent(new Event('pagehide'));
    expect(button.textContent).toBe('Ouvir resposta');
    expect(cancels).toBe(2);
  }finally{
    for(const [key,desc] of previous){
      if(desc)Object.defineProperty(globalThis,key,desc);
      else Reflect.deleteProperty(globalThis,key);
    }
  }
});
