# Linguagem visual do Universo GT

Gabriel Teodoro · TH · GATEON

A primeira tela é o estúdio do TH. A serra vista da janela reaparece nas aberturas e no portfólio. O azul acompanha a luz de fora. O laranja vem da luminária e do fone, marca as ações principais e conduz a câmera pela estrada. O texto usa branco e azul claro no tema escuro. A versão clara mantém tinta escura sobre fundo claro.

## Da janela ao vale

O botão **Ver abertura** fica na primeira tela dos dois universos. O acesso no fim do Creator e o botão de replay do Pro continuam disponíveis. A reprodução automática é opcional no Creator e preserva entradas por seção, preferências de movimento e o limite de uma vez por sessão.

Cada filme dura 10,5 segundos, tem 315 quadros e seis pontos de navegação. O Creator desce até a estrada e sobe em direção à janela do estúdio. O Pro segue a crista até a imagem do TH de costas. Os títulos são texto do site. A barra de navegação permite escolher uma cena, parar nela e continuar. Esc fecha a abertura. Ao ocultar a aba, a apresentação pausa até o visitante escolher continuar.

Os filmes são renderizados fora do navegador. Cada abertura usa uma única fonte de vídeo local, VP9 ou H.264, e um pôster WebP. Com economia de dados sinalizada pelo navegador, o visitante recebe apenas a imagem com os títulos e os controles. Se o servidor não informar os intervalos que permitem avançar pelo arquivo, uma escolha de cena pode usar uma cópia local temporária. Ela é liberada ao fechar o diálogo. O navegador nunca precisa baixar os dois voos para começar.

## Da estrada à chuva

O fone, a área de lives, a seção de vídeos e o guia levam à página da vinheta. O botão **Reproduzir vinheta** inicia uma edição de 12 segundos em 1920 × 1080. Os primeiros planos fazem o nome do universo e o TH passarem atrás das montanhas. O corte coincide com o trovão da gravação original. A segunda metade preserva a arte da cena de chuva do projeto. A página oferece legenda em português, descrição textual, reprodução em tela cheia pelos controles do navegador e download do MP4.

## Referências de movimento

A gravação de celular 989852 apontou três trechos. Por volta de 10 s apareciam os ícones, em 28 s a página da vinheta e em 43 s as formas geométricas do Pro. A revisão usou amostras dos dez vídeos enviados. A tabela resume as escolhas visuais. Nenhuma gravação de referência é distribuída no site.

| Referência | Elemento observado | Uso no site |
| --- | --- | --- |
| 665670 | Alternância entre ambientes e composição editorial | Estúdio, planos abertos e títulos curtos |
| 665679 | Ponto de luz que revela o espaço | Linha de luz no fundo do vale |
| 665680 | Aproximação e mudança de altura da câmera | Descida e retorno à serra |
| 665681 | Contraste entre leitura e assinatura final | Nome do criador no fim do voo |
| 665682 | Percurso luminoso entre montanhas | Caminho tridimensional, neblina e foco na curva |
| 665683 | Diagonais em primeiro plano | Oclusão das letras pelo relevo |
| 894479 | Produto em rotação | Giro do fone já presente entre o estúdio e as lives |
| 904165 | Interação curta no celular | Acesso no topo e cenas selecionáveis por toque |
| 988419 | Texto associado ao ritmo do corte | Aparição dos nomes na vinheta |
| 988514 | Luz concentrada na roupa | Casaco do TH no enquadramento do Pro |

## Como reproduzir

A partir da raiz, em uma cópia com histórico completo, use Bash, g++ com OpenMP, ImageMagick com suporte à fonte WOFF2 e FFmpeg com libx264, VP9 e Opus.

```sh
bash tools/serra/render.sh
bash tools/serra/vinheta.sh
```

O renderizador em C++ gera o relevo, a luz, as sombras de superfície, a névoa por distância e a câmera. O céu usa uma textura de nuvens criada para o projeto, guardada em tools/serra/ceu.webp. A montagem da vinheta lê o vídeo original pelo identificador do objeto Git na revisão 60eac9e. A fonte Anton e sua licença estão em assets/serra. Os arquivos de produção ficam fora do pacote do GitHub Pages.

Os testes de navegador cobrem a decodificação, a troca de cena, o foco, o replay, a economia de dados e o encerramento. A revisão de layout inclui 320, 375, 390, 430, 768, 1024, 1440 e 1920 px, além de telas deitadas. As medidas em Chromium são de emulação. A validação física de Safari, Android e reprodução em modo de baixo consumo continua registrada na issue 230.

O J.A.R.V.I.S. mostra sua função de guia local. As cores escolhidas pelo visitante, os atalhos, a leitura com movimento reduzido e os comandos de teclado devem continuar disponíveis em cada revisão.
