# Universo GT

[Site no ar](https://gabrielteodoro7.github.io/meu-site/) · [Modo Pro](https://gabrielteodoro7.github.io/meu-site/pro.html) · [GT Studio (página pública)](https://gabrielteodoro7.github.io/meu-site/admin.html)

- **TH (Gabriel Teodoro)** é o creator do Universo GT. A entrada principal reúne: transmissões, melhores momentos, fé, lifestyle, resenha e GT Arcade. A abertura cinematográfica pode ser iniciada manualmente; a reprodução automática fica nas preferências. Preferências, favoritos e recordes ficam no dispositivo.
- **J.A.R.V.I.S.** funciona por texto e ajuda a encontrar seções e conteúdos do próprio site. Em navegadores compatíveis, **Opções de voz** permite ouvir respostas com uma voz local em português do Brasil e, se houver reconhecimento local, ditar a pergunta. O microfone só é acionado ao clicar em **Ditar pergunta**; revise o texto antes de enviar. Não usa a voz do ChatGPT.
- **[Portfólio profissional](https://gabrielteodoro7.github.io/meu-site/pro.html)** abre diretamente no trabalho de Gabriel Teodoro. Inclui o [currículo em PDF](https://gabrielteodoro7.github.io/meu-site/assets/pro/Gabriel-Teodoro.pdf), [LinkedIn](https://www.linkedin.com/in/gabriel-teodoro-07718a37b), quatro demonstrações locais e um [contato para oportunidades](https://gabrielteodoro7.github.io/meu-site/pro.html#contato). Os dados públicos do GitHub são consultados ao entrar em Projetos ou chegar à lista pela rolagem.
- **GT Studio** permite preparar publicações, visualizar o texto e editar a configuração de canais e agenda. Dados publicados estão em `posts/`, `posts.json` e `creator.json`.

## Portfólio de Gabriel Teodoro

O Modo Pro em `pro.html` tem uma única página rolável. O atalho `#projetos` abre a busca. Também é possível compartilhar um estudo específico com `#projeto-pedeon`, `#projeto-aprimore`, `#projeto-launchcontrol` ou `#projeto-deu-bicho`. O texto, o currículo, os créditos e os links dos projetos continuam disponíveis sem JavaScript. Os exemplos interativos funcionam no navegador, sem pedidos, tarefas ou orçamentos reais.

A rolagem conduz uma sequência só, nos dois sentidos:

1. **Abertura e Sobre mim:** um corredor escuro termina nas portas do logo GT, que abrem para um estúdio branco com o retrato original de Gabriel. Um boneco dele senta no nome, acena e leva ao contato.
2. **PedeON:** o pedido sai do celular, corre pelos fios de uma rua em 3D, chega à lanchonete e vai de carro até a casa de quem pediu.
3. **Aprimore 6.0:** a câmera entra pela janela e chega ao caderno. As chaves de acessibilidade mudam a cena inteira.
4. **LaunchControl:** a roda do carrinho sai e o freio se desmonta para explicar cada etapa do serviço.
5. **DEU BICHO!:** a arte do jogo se separa em planos e, no fim, aparece no monitor da mesa de Gabriel.
6. **Trajetória:** o carro sai de Cidade Ocidental antes do amanhecer. As placas da estrada mostram a formação e os quatro projetos.
7. **Contato:** o sol nasce, a tela clareia e o estúdio branco volta com o retrato.

O 3D é WebGL2 escrito à mão em `assets/filme/`, sem biblioteca, modelo ou vídeo externo:

| Arquivo | Papel |
| --- | --- |
| `direcao.js` | Liga a rolagem às cenas e escolhe o que desenhar |
| `placa.js` | Pede o WebGL e recusa desenho por software |
| `corredor.js` | Corredor, portas e estúdio branco. Também abre o Creator |
| `malha.js`, `glifos.js`, `carro.js` | Geometria, letras e carro montados na hora |
| `mundo.js`, `cidade.js`, `caderno.js` | Luz e materiais, a rua do PedeON e a mesa do Aprimore |
| `freio.js` | Roda e freio do LaunchControl |
| `capitulos.js` | Coreografia de PedeON, Aprimore e LaunchControl, pedida na primeira rolagem |
| `bicho.js` | Planos da arte do DEU BICHO! e o recuo até a mesa |
| `estrada.js` | Estrada da Trajetória, do escuro ao nascer do sol |
| `boneco.js` | Boneco da abertura, desenhado por código. Chega depois que o nome pousa |

As cenas se montam em fatias de poucos milissegundos (`respiro` em `direcao.js`), para a rolagem e os toques não esperarem.

O botão de pausa no topo desliga a animação. A página então conta a mesma história em fotos tiradas das próprias cenas (`assets/pro/fotos.js`, `fotos.css` e `fotos/`), sem baixar o código do filme, e mantém o capítulo em que a pessoa estava. O boneco vira a imagem `assets/serra/mini-gabriel.webp`. Quem usa o aparelho com movimento reduzido já entra nessa versão e pode ligar a animação pelo mesmo botão. Sem WebGL ou com economia de dados, os capítulos aparecem em HTML e CSS. As telas de PedeON, Aprimore e LaunchControl são capturas reais dos projetos, com dados de exemplo. A arte do DEU BICHO! é conceitual e a página diz isso. A rua, as letras, o freio, a estrada e o boneco são ilustrações, não telas dos produtos nem fotos. A simulação de DEU BICHO! reproduz quatro configurações sem bots da [regra pública em C++](https://github.com/GabrielTeodoro7/Deu-Bicho/blob/5aab3783024180bf586eb81034143cadcf68676d/Source/DeuBicho/Private/HeistRules.cpp). A rolagem nativa funciona nos dois sentidos. O site respeita a preferência de movimento do dispositivo, a escolha no topo ou no rodapé e o modo de economia de dados sinalizado pelo navegador.

O currículo fica em `assets/pro/Gabriel-Teodoro.pdf`. Para atualizá-lo, edite `docs/pro-curriculo.html` e exporte uma página A4 com os fundos ativados, sem cabeçalhos ou rodapés do navegador. Confira o texto e os links antes da publicação. Os ícones das redes na abertura são do [Font Awesome Free](https://fontawesome.com) 7.3.1, com licença CC BY 4.0. A prévia para redes sociais é uma captura em 1200 × 630 do próprio portfólio.

## O quarto do TH

O Creator acontece inteiro dentro de uma miniatura do quarto de Gabriel, montada por código a partir do setup real. Na abertura, o boneco do modo Pro salta, acena e dança com o fone na mão. A rolagem aproxima a câmera, ele põe o fone e pula na cadeira para o "Ao vivo". Dali em diante muda de atividade a cada seção: live, vídeos, fé, academia, muay thai, games, futebol, resenha e fliperama. Sete objetos da abertura levam às seções. No tema claro, a lâmpada do quarto acende.

| Arquivo | Papel |
| --- | --- |
| `assets/serra/scene.js` | Chama o quarto quando a página termina de carregar. Com a animação parada, só no primeiro gesto |
| `assets/serra/palco.js`, `quarto.css` | Montam as seções, ligam a rolagem às paradas e trocam a cena pelas fotos |
| `assets/filme/quarto.js` | Câmeras, luzes e ações do boneco |
| `assets/filme/quarto-malha.js` | Peças do quarto |
| `assets/filme/quarto-luz.js`, `assets/serra/quarto-luz.webp` | Luz calculada antes e guardada ponto a ponto |
| `assets/serra/quarto/` | Fotos da cena para a versão parada. `oi.webp` e `oi-p.webp` abrem a página nas duas versões: a cena ao vivo começa no mesmo quadro |
| `tools/quarto/refaz.sh` | Recalcula a luz e as fotos depois de mudar uma peça, uma luz ou uma parada. Não vai para o site |

O botão do topo diz "Parar animação" ou "Ligar animação" em qualquer largura. É o mesmo do modo Pro, e a escolha vale nas duas páginas. Sem animação, sem placa de vídeo ou com economia de dados ligada no aparelho, as seções usam as fotos, cada uma pedida só quando chega perto.

## Canais oficiais do TH

[KICK: souoth](https://kick.com/souoth) · [YouTube: TH](https://www.youtube.com/@ugabrielteodoro) · [Instagram](https://www.instagram.com/ugabrielteodoro) · [TikTok](https://www.tiktok.com/@ugabrielteodoro)

O [player oficial da KICK](https://help.kick.com/pt-BR/articles/8010826-como-fazer-embed-da-sua-livestream-da-kick) carrega ao entrar na área Ao Vivo, sem som ou reprodução automática na abertura. Se o player não funcionar, o link direto continua disponível. A agenda não informa se a transmissão está no ar. Um selo online/offline independente do player exige consulta autenticada à API da KICK; não use segredos no GitHub Pages. O catálogo não lista vídeos que ainda não foram cadastrados.

## Publicação e segurança

O GitHub Pages é estático. **O GT Studio publicado é um editor público, não um painel privado.** Ele gera prévias, rascunhos e arquivos de exportação, mas não recebe credenciais nem publica. Não use o editor público para rascunhos confidenciais. O backend Java em `backend/` não faz parte do deploy.

Publique pela sua sessão autenticada no GitHub, de preferência por uma branch e um pull request. A opção antiga de publicação direta continua disponível apenas na cópia de desenvolvimento local, fora do pacote do Pages. Nunca coloque tokens no código, no repositório ou em mensagens.

### Publicar sem colar um token no Studio

1. Para uma publicação nova, confira a prévia, clique em **Gerar arquivos para baixar** e use **Baixar Markdown** e **Baixar entrada JSON**. A opção **Como publicar pelo GitHub** retorna a estas instruções. O rascunho JSON é uma cópia para continuar editando; não faz parte do site.
2. Na sua sessão autenticada no GitHub, crie uma branch. Adicione o Markdown em `posts/` e insira o objeto JSON no array existente de `posts.json`, sem sobrescrever o índice inteiro. Para editar uma publicação existente, confira o arquivo e a entrada originais antes de alterar. Antes de enviar, rode `python3 .github/scripts/check_public_posts.py` para validar o índice.
3. Para mudar canais ou agenda, use **Baixar configuração JSON** e revise as diferenças com o `creator.json` atual antes de incluir a mudança no PR. Deixe campos sem confirmação vazios. Rode `python3 .github/scripts/check_public_creator.py` antes de abrir o PR: ele verifica os links das plataformas, datas com fuso e campos obrigatórios dos vídeos.
4. Abra o pull request e confirme que **Responsive QA** passou. Depois de integrar na `main`, acompanhe **Deploy GitHub Pages** em [Actions](https://github.com/GabrielTeodoro7/meu-site/actions) e confira o resultado no site. Um PR aprovado ainda não é publicação.

Canais e agenda só aparecem como confirmados quando configurados. Sem integração oficial, o site não confirma se uma transmissão está no ar e não importa vídeos automaticamente. Quando há um clipe do YouTube no catálogo, o player carrega só depois de escolher assistir; o mesmo vídeo também pode ser aberto diretamente no YouTube.

## Desenvolvimento e verificação

```sh
python3 -m http.server 8080
```

Para rodar os testes no Chromium:

```sh
npm install --no-save --package-lock=false @playwright/test@1.56.1
npx playwright install chromium
npx playwright test --config=playwright.config.cjs
```

Não inicie o servidor manualmente enquanto roda os testes: a configuração Playwright inicia seu próprio servidor na porta 8080. A hospedagem usa o workflow `pages.yml` para publicar apenas arquivos públicos da branch `main`, depois que os testes passarem. A mesma suíte roda em pull requests destinados à `main`.

A checagem WebKit roda em paralelo sobre o pacote público: links oficiais sem
JavaScript, navegação do quarto após girar a tela, recuperação sem a folha do
quarto e capa do Modo Pro enquanto o 3D carrega. É um navegador simulado, não
substitui testar Safari no iPhone. Para repetir a checagem localmente, após
instalar a dependência do Playwright indicada acima:

```sh
npx playwright install webkit
bash .github/scripts/build_public_site.sh
npx playwright test --config=playwright.webkit.config.cjs
```

### Verificar os estilos públicos

Rode `python3 .github/scripts/check_public_css.py` antes de abrir o PR. A
publicação também confere as folhas no pacote final. Se a verificação apontar
Base64, envie o conteúdo original do arquivo como texto UTF-8. Em integrações
com GitHub, confira se o método já codifica o conteúdo antes de usar Base64.
A verificação não altera arquivos nem substitui os testes no navegador.

### Orçamento da primeira visita

A suíte Playwright mede a primeira abertura em Chromium, com viewport de 390 × 844, sem interação e sem cache. A home Creator tem teto de **110 KiB e 18 requisições**; o Modo Pro tem teto de **122 KiB de código, 102 KiB de arte e 14 requisições**, e a soma de 224 KiB também vale com a abertura em WebGL ligada. A cidade, o caderno, o freio, a estrada, a busca e a navegação rápida só são pedidos quando a rolagem se aproxima. O boneco em 3D chega depois da abertura e fica fora dessa conta: são 29 KiB, contando a geometria que ele divide com as outras cenas. O tamanho é medido antes da compressão. As duas páginas precisam abrir sem iframes nem chamadas de terceiros nesse cenário. Links externos e ações escolhidas pelo visitante ficam fora da medição.

Linha de base local do Creator: **196,5 KiB / 17** com a animação parada, já com a foto da abertura. Com ela ligada, o quarto entra depois que a página termina de carregar e a soma vai a **389,1 KiB** em 28 requisições, com teto próprio de 395 KiB em `creator-quarto-webgl.spec.js`. A capa do vídeo no monitor, de 75 KiB, só é pedida na primeira rolagem.

Linha de base local do Pro: **197,6 KiB / 11** sem WebGL, **223,2 KiB / 13** com WebGL e **189,7 KiB / 11** na versão em fotos. São limites contra regressões, não notas do Lighthouse ou medições de usuários em produção.

### Entradas animadas em telas largas

Edite `desktop-motion.css` para as animações do topo e das seções que entram
ao rolar no Creator. Depois do primeiro gesto, as seções do quarto seguem
`assets/serra/quarto.css`, sem essas entradas. A Rodada 43 já está nessa folha (inclusive Reflexo e
Memória), não em `styles.css`. Não copie esses efeitos para uma folha
compartilhada: mesmo dentro de uma regra de largura, o CSS compartilhado é
baixado por celulares. O Creator só solicita `desktop-motion.css` a partir
de 701 px, e os efeitos respeitam a preferência por movimento reduzido.
Confira `tests/touch-feedback.spec.js` e a margem indicada no teste de
orçamento antes de enviar o PR.
