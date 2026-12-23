// Exporta o quarto para o cálculo de luz: malha.bin (posição, normal, cor e emissão por vértice, mais os triângulos)
// e sondas.txt (onde o boneco fica em cada parada).
import {writeFileSync} from 'node:fs';
import {construir} from '../../assets/filme/quarto-malha.js';
import {PARADAS} from '../../assets/filme/quarto.js';
const g=await construir(),nv=g.p.length/3,nt=g.i.length/3,L=v=>(v/255)**2.2;
const f=new Float32Array(nv*12);
for(let k=0;k<nv;k++){
  const c=k*8,tipo=g.c[c+7]>>3,osso=g.c[c+7]&7,luz=(g.c[c+6]&255)/255;
  // Telas entram com a cor média da imagem.
  const cor=tipo===2?(osso===2?[.20,.16,.30]:[.32,.40,.62]):[0,1,2].map(e=>L(g.c[c+e]&255)),acesa=luz>.05;
  f.set([...g.p.slice(k*3,k*3+3),...g.n.slice(k*3,k*3+3),...cor,acesa?luz:0,osso,tipo],k*12);
}
writeFileSync('malha.bin',Buffer.concat([new Uint32Array([nv,nt]),f,new Uint32Array(g.i)].map(a=>Buffer.from(a.buffer))));
writeFileSync('sondas.txt',Object.values(PARADAS).map(({quem:[x,y,z]})=>[x,y,z>.3?z+.38:.92].join(' ')).join('\n')+'\n');
console.log('vértices',nv,'triângulos',nt);
