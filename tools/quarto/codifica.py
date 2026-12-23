# Guarda a luz calculada: assets/serra/quarto-luz.webp (256 colunas, três faixas, na ordem dos vértices) e
# assets/filme/quarto-luz.js (escalas e a luz que chega ao boneco em cada parada). Uso: python3 codifica.py [qualidade]
import json,os,re,sys
from pathlib import Path
import numpy as np
from PIL import Image
A=Path(__file__).resolve().parents[2]/'assets'
nv=int(np.fromfile('malha.bin',np.uint32,1)[0]);o=np.fromfile('luz.bin',np.float32).reshape(nv,4,3)
lampada=(o[:,0]/np.array([1,.80,.62])).mean(1);neon=o[:,3,0]
esc=[float(np.percentile(v,p)) for v,p in ((lampada,99.9),(o[:,1].max(1),99),(o[:,2].max(1),99.7),(neon,99.2))]
q=lambda x,e:np.clip(np.sqrt(np.clip(x/e,0,1))*255+.5,0,255).astype(np.uint8)
L=-(-nv//256);img=np.zeros((L*3*256,3),np.uint8)
img[:nv,0]=img[:nv,2]=q(lampada,esc[0]);img[:nv,1]=q(neon,esc[3])
img[L*256:L*256+nv]=q(o[:,1],esc[1]);img[2*L*256:2*L*256+nv]=q(o[:,2],esc[2])
saida=A/'serra/quarto-luz.webp'
Image.fromarray(img.reshape(L*3,256,3)).save(saida,quality=int(sys.argv[1]) if len(sys.argv)>1 else 93,method=6)
fmt=lambda v:re.sub(r'^(-?)0\.',r'\1.',('%.3f'%v).rstrip('0').rstrip('.')) or '0'
lista=lambda l:'['+','.join(map(fmt,l))+']'
(A/'filme/quarto-luz.js').write_text('// Gerado por tools/quarto. Escala das quatro luzes e a luz que chega ao boneco em cada parada:\n'
  '// quatro luzes, seis direções (+x -x +y -y +z -z), vermelho, verde e azul.\n'
  f'export const ESCALA={lista(esc)};\nexport const SONDAS=[\n'+',\n'.join(map(lista,json.load(open('sondas.json'))))+'\n];\n')
print('luz',os.path.getsize(saida),'bytes, escalas',[round(e,3) for e in esc])
