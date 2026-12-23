> Desde 23 de dezembro de 2026 a abertura acontece no [quarto do TH](../README.md#o-quarto-do-th). O registro abaixo descreve a versão anterior, da serra. As imagens dela saíram do site e continuam no histórico do repositório.

# O estúdio do TH

Gabriel Teodoro · Universo GT · GATEON · 15 de dezembro de 2026

O Creator começa na serra de madrugada. Quem entra pelo celular pode tocar nos objetos, usar as ações de live e vídeo ou continuar rolando. O casaco traz a história do TH. O retrato artístico da versão anterior fica nessa parte da página. O Modo Pro continua no cabeçalho e no final do percurso principal. Jogos e preferências vêm depois da comunidade e do contato.

## Evidências em Chromium

A [rodada 49549823629](https://github.com/GabrielTeodoro7/meu-site/actions/runs/49549823629) passou em 385 testes na revisão 9a338f8. O primeiro carregamento do Creator em 390 × 844 usou 17 requisições e 200.898 bytes decodificados. A versão anterior à correção de 9a338f8 havia falhado no toque de compartilhar a 320 px. A correção reservou espaço para os estilos carregados durante a rolagem.

As imagens abaixo foram capturadas no navegador durante essa rodada. A captura de desktop foi reduzida para a documentação. [Abrir a tela do celular em 390 px](estudio/estudio-390.jpg).

![Estúdio com serra ao fundo e objetos clicáveis, janela de 1440 por 900](estudio/estudio-1440.jpg)

![Três posições de rolagem em 390 px, do detalhe do fone à cabine](estudio/giro-390.jpg)

## Como explorar

| Objeto | Destino | Conteúdo |
|---|---|---|
| Microfone | #aovivo | KICK e canais oficiais. Horários só aparecem quando configurados. |
| Monitor | #conteudo | Vinheta, vídeos publicados e canais para acompanhar os próximos. |
| Casaco | #historia | Gabriel, os amigos, a fé, o treino e a GATEON. |
| Luvas | #muay-thai | Muay Thai e jiu-jítsu. |
| Controle | #gt-arcade | Reflexo, Memória de Sinais e Acende o Palco. |
| Crucifixo | #fe | Fé católica. |
| Fone | media/abertura-th.html | Abertura oficial TH vs. Breu, reproduzida por escolha do visitante. |

Os sete destinos são links nativos, acessíveis com Tab e Enter. A legenda aparece com foco ou ponteiro. J.A.R.V.I.S. entende os nomes dos objetos por regras locais. Voz e ditado permanecem opcionais e dependem de suporte do navegador. O ditado permite revisar o texto. Quem publica mantém a configuração em creator.json e os textos em posts.json.

## Direção de arte

A revisão usou 16 amostras visuais por vídeo enviado, totalizando 160. As referências serviram para estudar composição e movimento. Nenhum quadro, marca ou faixa de áudio das referências foi importado para o site. A amostragem não mede a cadência exata, os gestos, o motor gráfico ou a resposta ao toque do projeto filmado.

| Vídeo | Elemento observado | Aplicação neste ciclo |
|---|---|---|
| 665670 | Interiores em perspectiva e pausas editoriais | A leitura da história interrompe o percurso entre ambientes. |
| 665679 | Luz em expansão e troca de paleta | Recorte quente do fone em contraste com a luz fria da janela. |
| 665680 | Deslocamento frontal e órbita | Aproximação no estúdio, giro conduzido pela rolagem e recuo até a cabine. |
| 665681 | Título amplo depois de uma pausa | Chamada curta em Anton e encerramento na serra. |
| 665682 | Luz azul no vale em profundidade | Chuva sobre o vidro e luzes ao longe na serra. |
| 665683 | Diagonal em primeiro plano e retorno aos controles | Haste do microfone direciona o olhar às lives. |
| 894479 | Detalhe da concha de fones em rotação | Malha original, materiais e iluminação em Blender. |
| 904165 | Toque com mudança de foco entre formatos | Recorte dedicado ao celular e coordenadas recalculadas nos mesmos links. |
| 988419 | Palavras curtas em cortes rápidos | Texto da transição muda com o ângulo do fone e a chegada da mesa. |
| 988514 | Peça de roupa iluminada apresentada de vários ângulos | Casaco no encosto como entrada para a história. A órbita fica no fone. |

O estúdio é uma criação digital com auxílio de geração de imagem, a partir da direção de Gabriel e dos elementos visuais do repositório. A marca do casaco segue a referência da serra. O cômodo é uma composição em perspectiva com chuva, enquadramento animado e alvos sobre a imagem. Não permite circular livremente. O fone é tridimensional na produção. O navegador desenha os 48 ângulos pré-renderizados em canvas conforme a rolagem. Há menos liberdade de câmera que em uma cena 3D contínua, com a vantagem de dispensar uma GPU dedicada ou carregamento de motor 3D.

## Manutenção

- A imagem para celular retém os últimos 69% da largura. Ajustar o recorte e as coordenadas de .pontos em assets/serra/scene.css juntos. O teste de toque percorre os sete objetos em 320 px e os testes de enquadramento vão até 2560 px.
- A câmera usa as dimensões atuais e a posição da rolagem. A chuva é pausada fora do enquadramento. O modo de redução de movimento, a opção de efeitos desativados e a economia de dados compatível desligam a sequência. Erro na decodificação devolve uma cabine estática.
- Os seis arquivos do giro somam 667.220 bytes. A primeira tela não precisa deles. Cada folha decodificada tem 1792 × 896 pixels. As seis juntas podem ocupar cerca de 37 MiB em RGBA, além do canvas e dos buffers do navegador. Avaliar memória e fluidez em aparelhos físicos antes de ampliar o número de quadros.
- A distribuição inclui somente a lista de arquivos públicos do projeto. Este texto, os testes e o modelo de produção ficam de fora. O GT Studio é uma página estática pública. A publicação direta confere a conta e depende de autenticação e permissão de escrita do GitHub. A interface em si não tem proteção de servidor. Não incluir segredos no site.
- O ponto de recuperação da main é [85ae8a7](https://github.com/GabrielTeodoro7/meu-site/commit/85ae8a7767111a0d4b9a2eb9b8e2dfefcdb68167), preservado na branch backup/pre-reconstrucao-2026-12-15. Coordenação em [#229](https://github.com/GabrielTeodoro7/meu-site/pull/229). Consultar o último estado dos trabalhos paralelos antes de integrar uma proposta antiga sobre index.html. Preservar as redes de #221 e o retrato de #228.

## Reprodução

Na raiz do repositório, com Blender 4.3 e ImageMagick 6 disponíveis, gerar os quadros do modelo e depois as folhas WebP.

```sh
mkdir -p /tmp/th-frames
blender -b -t 8 -P tools/render_fones.py -- /tmp/th-frames 640 56 0 47
bash tools/pack_fones.sh /tmp/th-frames
```

Para testar, usar o ambiente Playwright do fluxo Responsive QA com Chromium instalado. A variável GT_PROOF aponta para uma pasta local opcional de capturas.

```sh
python3 -B -m unittest discover -s .github/scripts
mkdir -p /tmp/th-prova
GT_PROOF=/tmp/th-prova npx playwright test --config=playwright.config.cjs tests/travessia.spec.js tests/serra.spec.js
npx playwright test --config=playwright.config.cjs
```

Os testes em navegador automatizado cobrem a interação e o layout. Não medem o número de acessos simultâneos que o provedor suporta. Antes de uma campanha de grande alcance, revisar os limites de transferência, medir usuários reais com consentimento e planejar a distribuição de vídeo. A agenda permanece editorial e o status de transmissão deve ser confirmado no canal.
