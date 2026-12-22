// Abre o WebGL2 só quando há placa de vídeo de verdade. Desenhado no processador, o
// filme travaria a página, então quem chama recebe null e usa a composição em CSS.
export function abrirWebGL(tela,opcoes){
  const gl=tela.getContext("webgl2",{stencil:false,powerPreference:"high-performance",failIfMajorPerformanceCaveat:true,...opcoes});
  if(!gl)return null;
  let placa=String(gl.getParameter(gl.RENDERER));
  const info=placa==="WebKit WebGL"&&gl.getExtension("WEBGL_debug_renderer_info");
  if(info)placa=String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  if(!/swiftshader|llvmpipe|software|basic render/i.test(placa))return gl;
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return null;
}
